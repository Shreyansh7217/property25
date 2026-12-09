import { randomBytes } from "node:crypto";
import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import { prisma } from "@/lib/db/client";
import type { AuthorizationActor } from "@/lib/auth/session";
import {
  StampDutyRuleModel,
  StampDutyRuleRevisionModel,
  type RegulatoryReviewStatus,
  type RulePublicationStatus,
  type StampDutyRuleDoc,
} from "@/models/StampDutyRule";
import {
  doDateRangesOverlap,
  evaluateVersionedStampDutyRules,
  stampDutyRuleRecordSchema,
  type RuleEngineCalculationInput,
  type VersionedRuleEngineResult,
  type VersionedStampDutyRule,
} from "@/lib/calculators/stamp-duty-rule-engine";
import {
  assertAdminStampDutyRuleAccess,
  isStampDutyDbEngineEnabled,
} from "@/lib/calculators/stamp-duty-rollout-gate";
import { VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES } from "@/lib/calculators/stamp-duty-static-migration";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";

function generateRuleId(): string {
  return `sdr_${Date.now().toString(36)}${randomBytes(6).toString("hex")}`;
}

function mapDocToVersionedRule(doc: StampDutyRuleDoc): VersionedStampDutyRule {
  return {
    id: doc.id,
    ruleCode: doc.ruleCode,
    stateCode: doc.stateCode,
    stateName: doc.stateName,
    subJurisdictionCode: doc.subJurisdictionCode,
    subJurisdictionLabel: doc.subJurisdictionLabel,
    chargeType: doc.chargeType,
    transactionType: doc.transactionType,
    propertyCategory: doc.propertyCategory,
    buyerCategory: doc.buyerCategory,
    valuationBasis: doc.valuationBasis,
    valuationTermLabel: doc.valuationTermLabel,
    formula: doc.formula,
    roundingMode: doc.roundingMode,
    effectiveFrom: new Date(doc.effectiveFrom).toISOString().slice(0, 10),
    effectiveTo: doc.effectiveTo
      ? new Date(doc.effectiveTo).toISOString().slice(0, 10)
      : null,
    supersededByRuleId: doc.supersededByRuleId ?? null,
    officialDepartmentName: doc.officialDepartmentName,
    officialSourceUrl: doc.officialSourceUrl,
    officialReferenceCitation: doc.officialReferenceCitation,
    sourceVerificationDate: doc.sourceVerificationDate
      ? new Date(doc.sourceVerificationDate).toISOString().slice(0, 10)
      : null,
    exclusions: doc.exclusions ?? [],
    legalNotes: doc.legalNotes ?? "",
    reviewStatus: doc.reviewStatus,
    publicationStatus: doc.publicationStatus,
    version: doc.version ?? 1,
  };
}

async function writeRuleAuditAndRevision(params: {
  actorId: string;
  action: string;
  rule: StampDutyRuleDoc;
  changeReason: string;
}) {
  const revId = `sdrev_${Date.now().toString(36)}${randomBytes(4).toString("hex")}`;
  await Promise.all([
    StampDutyRuleRevisionModel.create({
      _id: revId,
      id: revId,
      ruleId: params.rule.id,
      ruleCode: params.rule.ruleCode,
      version: params.rule.version,
      changeReason: params.changeReason,
      actorId: params.actorId,
      snapshot: JSON.parse(JSON.stringify(params.rule)) as Record<string, unknown>,
      createdAt: new Date(),
    }),
    prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: "StampDutyRule",
        entityId: params.rule.id,
        nextState: {
          ruleCode: params.rule.ruleCode,
          stateCode: params.rule.stateCode,
          reviewStatus: params.rule.reviewStatus,
          publicationStatus: params.rule.publicationStatus,
          version: params.rule.version,
          changeReason: params.changeReason,
        } as never,
      },
    }),
  ]);
}

// ============================================================================
// A. CONTROLLED PUBLIC CALCULATOR ADAPTER (Phase 40)
// ============================================================================

/**
 * Evaluates statutory stamp duty & registration fees using:
 * 1. Approved & verified MongoDB rules ONLY when `ENABLE_STAMP_DUTY_DB_ENGINE=true` AND
 *    verified approved DB rules exist for that jurisdiction;
 * 2. Otherwise falls back seamlessly to the verified static-equivalent ruleset (MH, KA, DL),
 *    preserving 100% existing calculator accuracy and returning honest unavailable states for
 *    all unverified Indian States/UTs.
 */
export async function executeControlledStampDutyEstimate(
  input: RuleEngineCalculationInput
): Promise<{
  ruleSourceMode: "MONGODB_APPROVED_RULES" | "VERIFIED_STATIC_FALLBACK";
  result: VersionedRuleEngineResult;
}> {
  if (isStampDutyDbEngineEnabled() && isMongoConfigured()) {
    try {
      await connectToMongoDB();
      const dbDocs = await StampDutyRuleModel.find({
        stateCode: input.stateCode.trim().toUpperCase(),
        reviewStatus: "VERIFIED",
        publicationStatus: "APPROVED_FOR_PUBLIC",
      }).lean();

      if (dbDocs.length > 0) {
        const mapped = dbDocs.map(mapDocToVersionedRule);
        return {
          ruleSourceMode: "MONGODB_APPROVED_RULES",
          result: evaluateVersionedStampDutyRules(mapped, input),
        };
      }
    } catch {
      // Fall back safely to verified static rule engine without silently returning ₹0
    }
  }

  return {
    ruleSourceMode: "VERIFIED_STATIC_FALLBACK",
    result: evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      input
    ),
  };
}

// ============================================================================
// B. GATED SUPER ADMIN REGULATORY RULE CRUD & REVIEW WORKFLOW (Phases 38, 39, 42)
// ============================================================================

export async function listAdminStampDutyRules(
  actor: AuthorizationActor,
  filters?: { stateCode?: string; reviewStatus?: RegulatoryReviewStatus }
) {
  assertAdminStampDutyRuleAccess(actor);
  await connectToMongoDB();

  const query: Record<string, unknown> = {};
  if (filters?.stateCode?.trim()) {
    query.stateCode = filters.stateCode.trim().toUpperCase();
  }
  if (filters?.reviewStatus) {
    query.reviewStatus = filters.reviewStatus;
  }

  const docs = await StampDutyRuleModel.find(query)
    .sort({ stateCode: 1, chargeType: 1, effectiveFrom: -1 })
    .lean();

  return {
    items: docs.map(mapDocToVersionedRule),
    staticBaselineCount: VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES.length,
  };
}

export async function getAdminStampDutyRuleWithHistory(
  actor: AuthorizationActor,
  ruleId: string
) {
  assertAdminStampDutyRuleAccess(actor);
  await connectToMongoDB();

  const [doc, revisions] = await Promise.all([
    StampDutyRuleModel.findOne({ id: ruleId }).lean(),
    StampDutyRuleRevisionModel.find({ ruleId }).sort({ version: -1 }).limit(30).lean(),
  ]);
  if (!doc) {
    throw new PropertyNotFoundError("Stamp duty rule was not found.");
  }
  return {
    rule: mapDocToVersionedRule(doc),
    revisions: revisions.map((r) => ({
      id: r.id,
      version: r.version,
      changeReason: r.changeReason,
      actorId: r.actorId,
      createdAt: new Date(r.createdAt).toISOString(),
    })),
  };
}

async function assertNoOverlappingApprovedRule(candidate: {
  excludeRuleId?: string;
  stateCode: string;
  subJurisdictionCode: string;
  chargeType: string;
  transactionType: string;
  propertyCategory: string;
  buyerCategory: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}) {
  const filter: Record<string, unknown> = {
    stateCode: candidate.stateCode,
    subJurisdictionCode: candidate.subJurisdictionCode,
    chargeType: candidate.chargeType,
    transactionType: candidate.transactionType,
    propertyCategory: candidate.propertyCategory,
    buyerCategory: candidate.buyerCategory,
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
  };
  if (candidate.excludeRuleId) {
    filter.id = { $ne: candidate.excludeRuleId };
  }
  const existingApproved = await StampDutyRuleModel.find(filter).lean<StampDutyRuleDoc[]>();

  for (const row of existingApproved) {
    const rFrom = new Date(row.effectiveFrom).toISOString().slice(0, 10);
    const rTo = row.effectiveTo
      ? new Date(row.effectiveTo).toISOString().slice(0, 10)
      : null;
    if (doDateRangesOverlap(candidate.effectiveFrom, candidate.effectiveTo, rFrom, rTo)) {
      throw new PropertyConflictError(
        `Conflicting active rule "${row.ruleCode}" already covers ${candidate.stateCode}/${candidate.subJurisdictionCode} (${candidate.chargeType}) for effective range ${rFrom}..${rTo ?? "present"}. Supersede the older rule first.`
      );
    }
  }
}

export async function createAdminDraftStampDutyRule(
  actor: AuthorizationActor,
  rawPayload: unknown
) {
  assertAdminStampDutyRuleAccess(actor);
  const parsed = stampDutyRuleRecordSchema.parse(rawPayload);
  await connectToMongoDB();

  const existingCode = await StampDutyRuleModel.findOne({
    ruleCode: parsed.ruleCode,
  }).lean();
  if (existingCode) {
    throw new PropertyConflictError(
      `Rule code "${parsed.ruleCode}" already exists.`
    );
  }

  // Newly entered rules ALWAYS start in DRAFT/NEEDS_REVIEW until explicit approval workflow
  const id = generateRuleId();
  const now = new Date();
  const created = await StampDutyRuleModel.create({
    _id: id,
    id,
    ruleCode: parsed.ruleCode,
    stateCode: parsed.stateCode,
    stateName: parsed.stateName,
    subJurisdictionCode: parsed.subJurisdictionCode,
    subJurisdictionLabel: parsed.subJurisdictionLabel,
    chargeType: parsed.chargeType,
    transactionType: parsed.transactionType,
    propertyCategory: parsed.propertyCategory,
    buyerCategory: parsed.buyerCategory,
    valuationBasis: parsed.valuationBasis,
    valuationTermLabel: parsed.valuationTermLabel,
    formula: parsed.formula,
    roundingMode: parsed.roundingMode,
    effectiveFrom: new Date(`${parsed.effectiveFrom}T00:00:00.000Z`),
    effectiveTo: parsed.effectiveTo
      ? new Date(`${parsed.effectiveTo}T23:59:59.000Z`)
      : null,
    supersededByRuleId: null,
    officialDepartmentName: parsed.officialDepartmentName,
    officialSourceUrl: parsed.officialSourceUrl,
    officialReferenceCitation: parsed.officialReferenceCitation,
    sourceVerificationDate: parsed.sourceVerificationDate
      ? new Date(`${parsed.sourceVerificationDate}T00:00:00.000Z`)
      : null,
    exclusions: parsed.exclusions,
    legalNotes: parsed.legalNotes,
    reviewStatus: parsed.reviewStatus === "NEEDS_REVIEW" ? "NEEDS_REVIEW" : "DRAFT",
    publicationStatus: "DRAFT",
    version: 1,
    createdById: actor.userId,
    updatedById: actor.userId,
    reviewedById: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeRuleAuditAndRevision({
    actorId: actor.userId!,
    action: "STAMP_DUTY_RULE_CREATED",
    rule: created.toObject(),
    changeReason: "Initial draft regulatory rule created",
  });

  return mapDocToVersionedRule(created.toObject());
}

export async function transitionAdminStampDutyRuleStatus(
  actor: AuthorizationActor,
  ruleId: string,
  input: {
    expectedVersion: number;
    reviewStatus: RegulatoryReviewStatus;
    publicationStatus: RulePublicationStatus;
    sourceVerificationDate?: string | null;
    changeReason: string;
  }
) {
  assertAdminStampDutyRuleAccess(actor);
  if (!input.changeReason?.trim() || input.changeReason.trim().length < 5) {
    throw new PropertyValidationError(
      "A change reason (min 5 characters) is mandatory for regulatory status transitions."
    );
  }
  await connectToMongoDB();

  const existing = await StampDutyRuleModel.findOne({ id: ruleId }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Stamp duty rule was not found.");
  }
  if ((existing.version ?? 1) !== input.expectedVersion) {
    throw new PropertyConflictError(
      `Concurrent modification: expected version ${input.expectedVersion}, found ${existing.version ?? 1}.`
    );
  }

  const nextVerifDate =
    input.sourceVerificationDate ??
    (existing.sourceVerificationDate
      ? new Date(existing.sourceVerificationDate).toISOString().slice(0, 10)
      : null);

  if (input.reviewStatus === "VERIFIED" && !nextVerifDate) {
    throw new PropertyValidationError(
      "Cannot mark a regulatory rule VERIFIED without sourceVerificationDate."
    );
  }
  if (
    input.publicationStatus === "APPROVED_FOR_PUBLIC" &&
    input.reviewStatus !== "VERIFIED"
  ) {
    throw new PropertyValidationError(
      "Only VERIFIED rules can be marked APPROVED_FOR_PUBLIC."
    );
  }

  if (
    input.reviewStatus === "VERIFIED" &&
    input.publicationStatus === "APPROVED_FOR_PUBLIC"
  ) {
    await assertNoOverlappingApprovedRule({
      excludeRuleId: ruleId,
      stateCode: existing.stateCode,
      subJurisdictionCode: existing.subJurisdictionCode,
      chargeType: existing.chargeType,
      transactionType: existing.transactionType,
      propertyCategory: existing.propertyCategory,
      buyerCategory: existing.buyerCategory,
      effectiveFrom: new Date(existing.effectiveFrom).toISOString().slice(0, 10),
      effectiveTo: existing.effectiveTo
        ? new Date(existing.effectiveTo).toISOString().slice(0, 10)
        : null,
    });
  }

  const updated = await StampDutyRuleModel.findOneAndUpdate(
    { id: ruleId, version: input.expectedVersion },
    {
      $set: {
        reviewStatus: input.reviewStatus,
        publicationStatus: input.publicationStatus,
        sourceVerificationDate: nextVerifDate
          ? new Date(`${nextVerifDate}T00:00:00.000Z`)
          : null,
        reviewedById: actor.userId,
        reviewedAt: new Date(),
        updatedById: actor.userId,
        version: (existing.version ?? 1) + 1,
        updatedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    throw new PropertyConflictError("Concurrent modification while updating rule status.");
  }

  await writeRuleAuditAndRevision({
    actorId: actor.userId!,
    action: "STAMP_DUTY_RULE_REVIEWED",
    rule: updated,
    changeReason: input.changeReason.trim(),
  });

  return mapDocToVersionedRule(updated);
}
