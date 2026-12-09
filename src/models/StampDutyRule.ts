import mongoose, { Schema, type Model } from "mongoose";

/**
 * property25 — Versioned MongoDB Indian Stamp Duty & Registration Rule Models
 * (`stamp_duty_rules` + `stamp_duty_rule_revisions`) (BE-06 Phases 28, 29, 36, 37, 42).
 *
 * - Strictly separates STAMP_DUTY vs REGISTRATION_FEE vs STATUTORY_SURCHARGE.
 * - Uses restricted declarative JSON formula structures (ZERO JS eval strings!).
 * - Distinguishes regulatory `reviewStatus` from platform feature flags.
 * - Preserves immutable version history in `stamp_duty_rule_revisions`.
 */

export const STATUTORY_CHARGE_TYPES = [
  "STAMP_DUTY",
  "REGISTRATION_FEE",
  "STATUTORY_SURCHARGE",
] as const;
export type StatutoryChargeType = (typeof STATUTORY_CHARGE_TYPES)[number];

export const REGULATORY_REVIEW_STATUSES = [
  "DRAFT",
  "NEEDS_REVIEW",
  "VERIFIED",
  "SUPERSEDED",
  "REJECTED",
] as const;
export type RegulatoryReviewStatus = (typeof REGULATORY_REVIEW_STATUSES)[number];

export const RULE_PUBLICATION_STATUSES = [
  "DRAFT",
  "APPROVED_FOR_PUBLIC",
  "ARCHIVED",
] as const;
export type RulePublicationStatus = (typeof RULE_PUBLICATION_STATUSES)[number];

export interface FormulaAdditionalComponent {
  label: string;
  ratePercent: number;
  appliesTo: "CHARGEABLE_VALUE" | "BASE_DUTY";
}

export interface FormulaTierSlab {
  maxInclusiveInr: number | null; // null = unbounded upper slab
  ratePercent: number;
  label?: string;
}

export interface FormulaConcession {
  code: string;
  label: string;
  buyerCategory?: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE";
  propertyCategory?: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND";
  deltaPercent?: number; // e.g., -1 for 1% rebate
  overrideRatePercent?: number; // e.g., 4 for 4% sole female in Delhi
}

export type RestrictedRuleFormula =
  | {
      kind: "PERCENTAGE";
      ratePercent: number;
      minFeeInr?: number | null;
      maxFeeInr?: number | null;
      additionalComponents?: FormulaAdditionalComponent[];
      concessions?: FormulaConcession[];
    }
  | {
      kind: "FIXED_FEE";
      fixedFeeInr: number;
    }
  | {
      kind: "PERCENTAGE_PLUS_FIXED";
      ratePercent: number;
      fixedFeeInr: number;
      fixedFeeLabel?: string;
      minFeeInr?: number | null;
      maxFeeInr?: number | null;
      concessions?: FormulaConcession[];
    }
  | {
      kind: "TIERED_SLABS";
      slabs: FormulaTierSlab[];
      minFeeInr?: number | null;
      maxFeeInr?: number | null;
      additionalComponents?: FormulaAdditionalComponent[];
      concessions?: FormulaConcession[];
    };

export interface StampDutyRuleDoc {
  _id: string;
  id: string;
  ruleCode: string;
  stateCode: string;
  stateName: string;
  subJurisdictionCode: string;
  subJurisdictionLabel: string;
  chargeType: StatutoryChargeType;
  transactionType: "SALE" | "CONVEYANCE" | "GIFT" | "LEASE";
  propertyCategory: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND" | "ANY";
  buyerCategory: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE" | "ANY";
  valuationBasis:
    | "HIGHER_OF_DEED_OR_GUIDELINE"
    | "DECLARED_VALUE"
    | "GUIDELINE_VALUE_REQUIRED";
  valuationTermLabel: string;
  formula: RestrictedRuleFormula;
  roundingMode: "NEAREST_RUPEE" | "CEIL_RUPEE" | "CEIL_100";
  effectiveFrom: Date;
  effectiveTo: Date | null;
  supersededByRuleId: string | null;
  officialDepartmentName: string;
  officialSourceUrl: string;
  officialReferenceCitation: string;
  sourceVerificationDate: Date | null;
  exclusions: string[];
  legalNotes: string;
  reviewStatus: RegulatoryReviewStatus;
  publicationStatus: RulePublicationStatus;
  version: number;
  createdById: string | null;
  updatedById: string | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StampDutyRuleRevisionDoc {
  _id: string;
  id: string;
  ruleId: string;
  ruleCode: string;
  version: number;
  changeReason: string;
  actorId: string;
  snapshot: Record<string, unknown>;
  createdAt: Date;
}

const stampDutyRuleSchema = new Schema<StampDutyRuleDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    ruleCode: { type: String, required: true, unique: true },
    stateCode: { type: String, required: true, index: true },
    stateName: { type: String, required: true },
    subJurisdictionCode: { type: String, required: true },
    subJurisdictionLabel: { type: String, required: true },
    chargeType: {
      type: String,
      enum: [...STATUTORY_CHARGE_TYPES],
      required: true,
    },
    transactionType: {
      type: String,
      enum: ["SALE", "CONVEYANCE", "GIFT", "LEASE"],
      default: "SALE",
    },
    propertyCategory: {
      type: String,
      enum: ["RESIDENTIAL", "COMMERCIAL", "PLOT_LAND", "ANY"],
      default: "ANY",
    },
    buyerCategory: {
      type: String,
      enum: ["MALE", "FEMALE_SOLE", "JOINT_MALE_FEMALE", "ANY"],
      default: "ANY",
    },
    valuationBasis: {
      type: String,
      enum: [
        "HIGHER_OF_DEED_OR_GUIDELINE",
        "DECLARED_VALUE",
        "GUIDELINE_VALUE_REQUIRED",
      ],
      default: "HIGHER_OF_DEED_OR_GUIDELINE",
    },
    valuationTermLabel: { type: String, required: true },
    formula: { type: Schema.Types.Mixed, required: true },
    roundingMode: {
      type: String,
      enum: ["NEAREST_RUPEE", "CEIL_RUPEE", "CEIL_100"],
      default: "NEAREST_RUPEE",
    },
    effectiveFrom: { type: Date, required: true, index: true },
    effectiveTo: { type: Date, default: null },
    supersededByRuleId: { type: String, default: null },
    officialDepartmentName: { type: String, required: true },
    officialSourceUrl: { type: String, required: true },
    officialReferenceCitation: { type: String, required: true },
    sourceVerificationDate: { type: Date, default: null },
    exclusions: { type: [String], default: [] },
    legalNotes: { type: String, default: "" },
    reviewStatus: {
      type: String,
      enum: [...REGULATORY_REVIEW_STATUSES],
      default: "DRAFT",
    },
    publicationStatus: {
      type: String,
      enum: [...RULE_PUBLICATION_STATUSES],
      default: "DRAFT",
    },
    version: { type: Number, default: 1 },
    createdById: { type: String, default: null },
    updatedById: { type: String, default: null },
    reviewedById: { type: String, default: null },
    reviewedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "stamp_duty_rules", versionKey: false, id: false }
);

stampDutyRuleSchema.index({
  stateCode: 1,
  subJurisdictionCode: 1,
  chargeType: 1,
  reviewStatus: 1,
  publicationStatus: 1,
  effectiveFrom: -1,
});

const stampDutyRuleRevisionSchema = new Schema<StampDutyRuleRevisionDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    ruleId: { type: String, required: true, index: true },
    ruleCode: { type: String, required: true },
    version: { type: Number, required: true },
    changeReason: { type: String, required: true },
    actorId: { type: String, required: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "stamp_duty_rule_revisions", versionKey: false, id: false }
);

stampDutyRuleRevisionSchema.index({ ruleId: 1, version: -1 });

export const StampDutyRuleModel: Model<StampDutyRuleDoc> =
  (mongoose.models.StampDutyRule as Model<StampDutyRuleDoc> | undefined) ??
  mongoose.model<StampDutyRuleDoc>(
    "StampDutyRule",
    stampDutyRuleSchema,
    "stamp_duty_rules"
  );

export const StampDutyRuleRevisionModel: Model<StampDutyRuleRevisionDoc> =
  (mongoose.models.StampDutyRuleRevision as Model<StampDutyRuleRevisionDoc> | undefined) ??
  mongoose.model<StampDutyRuleRevisionDoc>(
    "StampDutyRuleRevision",
    stampDutyRuleRevisionSchema,
    "stamp_duty_rule_revisions"
  );
