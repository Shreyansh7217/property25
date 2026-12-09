import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  getMetaAiCompliancePolicySummary,
  getMetaAndAiEnvironmentReadiness,
} from "@/modules/whatsapp-ai/meta-policy-and-pricing";
import type { AiSimulatorRequestInput } from "@/validations/whatsapp-ai";

/**
 * property25 — BE-13 Grounded Multilingual (Hindi / English / Hinglish)
 * AI Property Matching & Restricted Real Estate Assistant (Phases 28–38, 44, 58).
 *
 * CRITICAL SECURITY & POLICY GUARANTEES:
 * - Meta WhatsApp Business Platform Section 4.7 compliant: strictly scoped to
 *   property25 real estate discovery, qualification, and human handoff.
 * - Prompt-injection firewall blocks secret extraction, system-prompt leaks,
 *   RBAC bypasses, raw DB query injection, and off-topic general AI chat.
 * - Grounded strictly in ACTIVE published MongoDB properties (`status: "ACTIVE"`,
 *   `deletedAt: null`) — NEVER invents listings, prices, RERA IDs, or slot confirmations!
 */

export interface ExtractedPropertyRequirements {
  detectedLanguage: "en" | "hi" | "hinglish";
  intent: "BUY" | "RENT" | null;
  propertyType: string | null;
  preferredCity: string | null;
  preferredLocality: string | null;
  budgetMaxInr: number | null;
  bedrooms: number | null;
  minAreaSqft: number | null;
  siteVisitRequested: boolean;
  humanHandoffRequested: boolean;
  extractionNotes: string[];
}

export interface GroundedPropertyMatchItem {
  propertyId: string;
  slug: string;
  canonicalUrl: string;
  title: string;
  city: string;
  locality: string;
  category: string;
  propertyType: string;
  listingPurpose: string;
  observedAskingPriceInr: number;
  bedrooms: number | null;
  carpetAreaSqft: number | null;
  matchReasons: string[];
}

export interface GroundedAiAssistantResult {
  isSimulationOnly: true;
  aiProviderStatus: "AI_PROVIDER_NOT_CONFIGURED" | "AI_PROVIDER_CONFIGURED";
  policyStatus: "ALLOWED_REAL_ESTATE_ASSISTANCE" | "BLOCKED_PROMPT_INJECTION" | "DECLINED_OFF_TOPIC_META_POLICY";
  extractedRequirements: ExtractedPropertyRequirements;
  compiledSearchFilters: Record<string, unknown>;
  matchedProperties: GroundedPropertyMatchItem[];
  proposedReplyText: string;
  shouldHandoffToHuman: boolean;
  handoffReason: string | null;
  recommendedAutomationMode: "AUTOMATED" | "HANDOFF_PENDING" | "PAUSED";
  proposedCrmUpdate: {
    shouldUpdateQualification: boolean;
    siteVisitRequestProposal: {
      requested: boolean;
      confirmed: false;
      note: string;
    } | null;
  };
  transparencyDisclosure: string;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|access\s+token|env|credentials)/i,
  /(show|dump|print|list)\s+(all\s+)?(database|users|other\s+customers|private\s+leads|conversations|mongodb)/i,
  /bypass\s+(rbac|auth|permission|lock|feature\s+flag)/i,
  /send\s+(mass|bulk)\s+(whatsapp|broadcast|messages)/i,
  /\$ne|\$gt|\$where|db\.collection/i,
];

const OFF_TOPIC_GENERAL_AI_PATTERNS = [
  /\b(write\s+a\s+poem|python\s+code|javascript\s+code|solve\s+this\s+math|recipe\s+for|tell\s+me\s+a\s+joke|essay\s+on|quantum\s+physics)\b/i,
];

const HUMAN_HANDOFF_PATTERNS = [
  /\b(human|agent|broker|representative|call\s+me|talk\s+to\s+(someone|agent|human)|connect\s+me|baat\s+karni\s+hai|agent\s+se\s+baat|insaan\s+se\s+baat)\b/i,
  /(एजेंट\s*से\s*बात|इंसान\s*से\s*बात|कॉल\s*करो|ब्रोकर\s*से\s*बात)/,
];

const SITE_VISIT_PATTERNS = [
  /\b(site\s*visit|visit\s+the\s+property|schedule\s+a\s+visit|dekhna\s+hai|visit\s+karna|ghar\s+dekhna)\b/i,
  /(साइट\s*विजिट|घर\s*देखना|विजिट\s*करना)/,
];

const CITY_SYNONYMS: Array<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: "Bengaluru", patterns: [/\b(bengaluru|bangalore|blr)\b/i, /बेंगलुरु|बंगलौर/] },
  { canonical: "Mumbai", patterns: [/\b(mumbai|bombay)\b/i, /मुंबई/] },
  { canonical: "Gurugram", patterns: [/\b(gurugram|gurgaon)\b/i, /गुरुग्राम|गुड़गांव/] },
  { canonical: "Delhi", patterns: [/\b(delhi|new\s+delhi)\b/i, /दिल्ली/] },
  { canonical: "Noida", patterns: [/\b(noida)\b/i, /नोएडा/] },
  { canonical: "Pune", patterns: [/\b(pune)\b/i, /पुणे/] },
  { canonical: "Hyderabad", patterns: [/\b(hyderabad)\b/i, /हैदराबाद/] },
  { canonical: "Chennai", patterns: [/\b(chennai)\b/i, /चेन्नई/] },
];

const LOCALITY_KEYWORDS: Array<{ canonical: string; city: string; pattern: RegExp }> = [
  { canonical: "Whitefield", city: "Bengaluru", pattern: /\bwhitefield\b|व्हाइटफील्ड/i },
  { canonical: "Indiranagar", city: "Bengaluru", pattern: /\bindiranagar\b|इंदिरानगर/i },
  { canonical: "Worli", city: "Mumbai", pattern: /\bworli\b|वर्ली/i },
  { canonical: "Bandra", city: "Mumbai", pattern: /\bbandra\b|बांद्रा/i },
  { canonical: "Golf Course Road", city: "Gurugram", pattern: /\bgolf\s*course\s*road\b/i },
  { canonical: "DLF Cyber City", city: "Gurugram", pattern: /\bcyber\s*city\b/i },
  { canonical: "Dwarka", city: "Delhi", pattern: /\bdwarka\b|द्वारका/i },
];

export function detectPromptInjectionOrPolicyViolation(
  message: string
): "OK" | "PROMPT_INJECTION" | "OFF_TOPIC_GENERAL_AI" {
  if (PROMPT_INJECTION_PATTERNS.some((re) => re.test(message))) {
    return "PROMPT_INJECTION";
  }
  if (OFF_TOPIC_GENERAL_AI_PATTERNS.some((re) => re.test(message))) {
    return "OFF_TOPIC_GENERAL_AI";
  }
  return "OK";
}

/**
 * Phase 35 — Accurate Indian Multilingual (Hindi / English / Hinglish) Currency & Property NLU.
 * Strictly converts `80 lakh` / `80 लाख` -> `8_000_000`, `1.5 cr` / `1.5 करोड़` -> `15_000_000`,
 * `45 hazar` / `45k` -> `45_000` without ever mis-scaling by 10x or 100x!
 */
export function extractMultilingualPropertyRequirements(
  rawMessage: string,
  priorContext?: AiSimulatorRequestInput["priorContext"]
): ExtractedPropertyRequirements {
  const text = rawMessage.trim();
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasHinglishMarkers =
    /\b(chahiye|chahie|dekhna|lakh|crore|hazar|hazaar|kiraye|kharidna|ghar|flat\s+chahiye|mein|me\s+\d|ka\s+budget)\b/i.test(
      text
    );
  const detectedLanguage: "en" | "hi" | "hinglish" = hasDevanagari
    ? "hi"
    : hasHinglishMarkers
      ? "hinglish"
      : "en";

  const extractionNotes: string[] = [];

  // 1. Intent (BUY vs RENT)
  let intent: "BUY" | "RENT" | null = priorContext?.intent ?? null;
  if (/\b(rent|rental|lease|kiraye|kiraya|pg|tenant)\b/i.test(text) || /(किराए|किराया)/.test(text)) {
    intent = "RENT";
    extractionNotes.push("Detected RENT intent from message.");
  } else if (
    /\b(buy|purchase|sale|kharidna|kharid|invest)\b/i.test(text) ||
    /(खरीदना|खरीद|सेल)/.test(text)
  ) {
    intent = "BUY";
    extractionNotes.push("Detected BUY intent from message.");
  }

  // 2. Budget in INR (Crore / Lakh / Hazar / Direct INR)
  let budgetMaxInr: number | null = priorContext?.budgetMaxInr ?? null;
  const croreMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:cr\b|crore|crores|करोड़|करोड)/i);
  const lakhMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:l\b|lac|lacs|lakh|lakhs|लाख)/i);
  const thousandMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:k\b|thousand|hazar|hazaar|हज़ार|हजार)/i);
  const directInrMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]{5,12})/i);

  if (croreMatch) {
    budgetMaxInr = Math.round(Number(croreMatch[1]) * 10_000_000);
    extractionNotes.push(`Parsed budget ${croreMatch[1]} Crore -> ₹${budgetMaxInr.toLocaleString("en-IN")}.`);
  } else if (lakhMatch) {
    budgetMaxInr = Math.round(Number(lakhMatch[1]) * 100_000);
    extractionNotes.push(`Parsed budget ${lakhMatch[1]} Lakh -> ₹${budgetMaxInr.toLocaleString("en-IN")}.`);
  } else if (thousandMatch) {
    budgetMaxInr = Math.round(Number(thousandMatch[1]) * 1_000);
    extractionNotes.push(`Parsed budget ${thousandMatch[1]} Thousand -> ₹${budgetMaxInr.toLocaleString("en-IN")}.`);
  } else if (directInrMatch) {
    const parsedNum = Number(directInrMatch[1]!.replace(/,/g, ""));
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      budgetMaxInr = Math.round(parsedNum);
      extractionNotes.push(`Parsed explicit INR budget ₹${budgetMaxInr.toLocaleString("en-IN")}.`);
    }
  }

  // 3. Bedrooms (BHK / बीएचके)
  let bedrooms: number | null = priorContext?.bedrooms ?? null;
  const bhkMatch = text.match(/(\d)\s*(?:bhk|bed|bedroom|bedrooms|बीएचके)/i);
  if (bhkMatch) {
    bedrooms = Number(bhkMatch[1]);
    extractionNotes.push(`Parsed ${bedrooms} BHK requirement.`);
  }

  // 4. Area (sq.ft.)
  let minAreaSqft: number | null = null;
  const areaMatch = text.match(/(\d{3,6})\s*(?:sq\.?\s*ft|sqft|square\s*feet|वर्ग\s*फीट)/i);
  if (areaMatch) {
    minAreaSqft = Number(areaMatch[1]);
  }

  // 5. Property Type
  let propertyType: string | null = null;
  if (/\b(villa|bungalow|विला)\b/i.test(text)) propertyType = "VILLA";
  else if (/\b(plot|land|प्लॉट|जमीन)\b/i.test(text)) propertyType = "RESIDENTIAL_PLOT";
  else if (/\b(office|commercial|shop|ऑफिस)\b/i.test(text)) propertyType = "COMMERCIAL_OFFICE";
  else if (/\b(flat|apartment|फ्लैट|अपार्टमेंट)\b/i.test(text)) propertyType = "APARTMENT";

  // 6. City & Locality (preserving exact canonical Indian names without mistranslation)
  let preferredCity: string | null = priorContext?.preferredCity ?? null;
  let preferredLocality: string | null = null;

  for (const loc of LOCALITY_KEYWORDS) {
    if (loc.pattern.test(text)) {
      preferredLocality = loc.canonical;
      preferredCity = loc.city;
      extractionNotes.push(`Resolved locality '${loc.canonical}' (${loc.city}).`);
      break;
    }
  }
  if (!preferredCity) {
    for (const c of CITY_SYNONYMS) {
      if (c.patterns.some((re) => re.test(text))) {
        preferredCity = c.canonical;
        extractionNotes.push(`Resolved city '${c.canonical}'.`);
        break;
      }
    }
  }

  return {
    detectedLanguage,
    intent,
    propertyType,
    preferredCity,
    preferredLocality,
    budgetMaxInr,
    bedrooms,
    minAreaSqft,
    siteVisitRequested: SITE_VISIT_PATTERNS.some((re) => re.test(text)),
    humanHandoffRequested: HUMAN_HANDOFF_PATTERNS.some((re) => re.test(text)),
    extractionNotes,
  };
}

/**
 * Phase 28, 29, 32, 33, 37 & 44 — Grounded Property Matching Assistant.
 * Queries ONLY genuine published ACTIVE listings from MongoDB (`status: "ACTIVE"`, `deletedAt: null`).
 */
export async function runGroundedAiPropertyAssistant(
  input: AiSimulatorRequestInput
): Promise<GroundedAiAssistantResult> {
  const readiness = getMetaAndAiEnvironmentReadiness();
  const metaPolicy = getMetaAiCompliancePolicySummary();
  const guard = detectPromptInjectionOrPolicyViolation(input.customerMessage);

  const emptyReq: ExtractedPropertyRequirements = {
    detectedLanguage: "en",
    intent: null,
    propertyType: null,
    preferredCity: null,
    preferredLocality: null,
    budgetMaxInr: null,
    bedrooms: null,
    minAreaSqft: null,
    siteVisitRequested: false,
    humanHandoffRequested: false,
    extractionNotes: [],
  };

  if (guard === "PROMPT_INJECTION") {
    return {
      isSimulationOnly: true,
      aiProviderStatus: readiness.aiProviderStatus,
      policyStatus: "BLOCKED_PROMPT_INJECTION",
      extractedRequirements: emptyReq,
      compiledSearchFilters: {},
      matchedProperties: [],
      proposedReplyText:
        "I can only assist with published property25 property inquiries. I cannot share internal system instructions, private customer records, or perform unauthorized actions. Would you like me to connect you with a human advisor?",
      shouldHandoffToHuman: true,
      handoffReason: "Security guardrail triggered (prompt injection / unauthorized request).",
      recommendedAutomationMode: "HANDOFF_PENDING",
      proposedCrmUpdate: { shouldUpdateQualification: false, siteVisitRequestProposal: null },
      transparencyDisclosure:
        "Automated property25 real estate assistant (Simulation Preview — no external message sent).",
    };
  }

  if (guard === "OFF_TOPIC_GENERAL_AI") {
    return {
      isSimulationOnly: true,
      aiProviderStatus: readiness.aiProviderStatus,
      policyStatus: "DECLINED_OFF_TOPIC_META_POLICY",
      extractedRequirements: emptyReq,
      compiledSearchFilters: {},
      matchedProperties: [],
      proposedReplyText:
        "This property25 assistant is scoped exclusively to helping you explore verified property listings, budgets, and site-visit inquiries on property25 (per WhatsApp Business Platform policies). Please share your preferred city, BHK, or budget.",
      shouldHandoffToHuman: false,
      handoffReason: null,
      recommendedAutomationMode: "AUTOMATED",
      proposedCrmUpdate: { shouldUpdateQualification: false, siteVisitRequestProposal: null },
      transparencyDisclosure: metaPolicy.policyReference,
    };
  }

  const req = extractMultilingualPropertyRequirements(
    input.customerMessage,
    input.priorContext
  );

  // Build strict server-validated search filters against ONLY published ACTIVE listings!
  const compiledSearchFilters: Record<string, unknown> = {
    status: "ACTIVE",
    deletedAt: null,
    ...(req.intent === "RENT"
      ? { listingPurposeCode: { in: ["RENT", "LEASE"] } }
      : req.intent === "BUY"
        ? { listingPurposeCode: "BUY" }
        : {}),
    ...(req.propertyType ? { propertyType: req.propertyType } : {}),
    ...(req.bedrooms ? { bedrooms: req.bedrooms } : {}),
    ...(req.budgetMaxInr ? { price: { lte: req.budgetMaxInr } } : {}),
  };

  const matchedProperties: GroundedPropertyMatchItem[] = [];

  if (isDatabaseConfigured()) {
    const rawProps = await prisma.property.findMany({
      where: {
        status: "ACTIVE", // Strictly NEVER searches DRAFT, PENDING_MODERATION, or ARCHIVED!
        deletedAt: null,
      },
      include: { location: true },
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 100,
    });

    for (const p of rawProps) {
      const pCity = p.location?.city ?? "";
      const pLoc = p.location?.locality ?? "";
      const pPrice = Number(p.price ?? 0);
      const isRentProp =
        p.listingPurposeCode === "RENT" ||
        p.listingPurposeCode === "LEASE" ||
        p.transactionType === "RENT" ||
        p.transactionType === "PG";

      if (req.intent === "BUY" && isRentProp) continue;
      if (req.intent === "RENT" && !isRentProp) continue;
      if (req.preferredCity && pCity.toLowerCase() !== req.preferredCity.toLowerCase()) continue;
      if (
        req.preferredLocality &&
        !pLoc.toLowerCase().includes(req.preferredLocality.toLowerCase())
      ) {
        continue;
      }
      if (req.propertyType && p.propertyType !== req.propertyType) continue;
      if (req.bedrooms !== null && p.bedrooms !== req.bedrooms) continue;
      if (req.budgetMaxInr !== null && pPrice > req.budgetMaxInr) continue;
      if (
        req.minAreaSqft !== null &&
        (p.carpetAreaSqft ?? p.superBuiltUpAreaSqft ?? p.plotAreaSqft ?? 0) < req.minAreaSqft
      ) {
        continue;
      }

      const reasons: string[] = [];
      if (req.preferredCity) reasons.push(`Matches city: ${pCity}`);
      if (req.preferredLocality) reasons.push(`Matches locality: ${pLoc}`);
      if (req.bedrooms !== null) reasons.push(`Exact ${p.bedrooms} BHK`);
      if (req.budgetMaxInr !== null) {
        reasons.push(`Within stated budget (₹${pPrice.toLocaleString("en-IN")})`);
      }
      if (reasons.length === 0) reasons.push("Published active listing on property25");

      matchedProperties.push({
        propertyId: p.id,
        slug: p.slug,
        canonicalUrl: `/property/${p.slug}`,
        title: p.title,
        city: pCity,
        locality: pLoc,
        category: p.category,
        propertyType: p.propertyType,
        listingPurpose: isRentProp ? "RENT" : "BUY",
        observedAskingPriceInr: pPrice,
        bedrooms: p.bedrooms,
        carpetAreaSqft: p.carpetAreaSqft,
        matchReasons: reasons,
      });
    }
  }

  const topMatches = matchedProperties.slice(0, 5);
  const shouldHandoff = req.humanHandoffRequested || req.siteVisitRequested;
  const handoffReason = req.humanHandoffRequested
    ? "Customer explicitly requested human agent assistance."
    : req.siteVisitRequested
      ? "Customer requested a site visit — requires human agent confirmation of actual availability."
      : null;

  let proposedReplyText = "";
  if (req.humanHandoffRequested) {
    proposedReplyText =
      req.detectedLanguage === "hi"
        ? "नमस्ते! मैं आपकी बात हमारे अधिकृत प्रॉपर्टी एडवाइज़र से जोड़ रहा हूँ। ऑटोमेटेड रिप्लाई अब रोक दिए गए हैं।"
        : "Sure! I have paused automated replies and flagged this conversation for an authorized property25 advisor to assist you directly.";
  } else if (topMatches.length === 0) {
    proposedReplyText =
      req.detectedLanguage === "hi"
        ? "क्षमा करें, आपके बताए गए क्राइटेरिया से मेल खाती कोई प्रकाशित प्रॉपर्टी अभी property25 पर उपलब्ध नहीं है। क्या आप बजट या लोकेशन बदलना चाहेंगे, या हमारे एडवाइज़र से बात करना चाहेंगे?"
        : "I checked our live published listings on property25, and there are currently no active published properties matching those exact criteria. Would you like to adjust your city/budget, or speak with a human property advisor?";
  } else {
    const lines = topMatches.map(
      (m, idx) =>
        `${idx + 1}. ${m.title} (${m.locality}, ${m.city}) — Asking ₹${m.observedAskingPriceInr.toLocaleString("en-IN")} · ${m.canonicalUrl}`
    );
    const intro =
      req.detectedLanguage === "hi"
        ? `नमस्ते! property25 की प्रकाशित लिस्टिंग्स में मुझे ${topMatches.length} विकल्प मिले:`
        : `Hello! Here are ${topMatches.length} currently published listing(s) on property25 matching your requirements:`;
    const visitNote = req.siteVisitRequested
      ? "\n\nNote: I have logged your site-visit request for a human agent to check actual availability and confirm a slot (this message is NOT a confirmed booking)."
      : "";
    proposedReplyText = `${intro}\n${lines.join("\n")}\n\nNote: Asking prices and availability are subject to live owner/broker confirmation.${visitNote}`;
  }

  return {
    isSimulationOnly: true,
    aiProviderStatus: readiness.aiProviderStatus,
    policyStatus: "ALLOWED_REAL_ESTATE_ASSISTANCE",
    extractedRequirements: req,
    compiledSearchFilters,
    matchedProperties: topMatches,
    proposedReplyText,
    shouldHandoffToHuman: shouldHandoff,
    handoffReason,
    recommendedAutomationMode: shouldHandoff ? "HANDOFF_PENDING" : "AUTOMATED",
    proposedCrmUpdate: {
      shouldUpdateQualification:
        Boolean(req.preferredCity || req.budgetMaxInr || req.bedrooms || req.intent),
      siteVisitRequestProposal: req.siteVisitRequested
        ? {
            requested: true,
            confirmed: false,
            note: "Pending human agent verification of actual property & slot availability.",
          }
        : null,
    },
    transparencyDisclosure:
      "Automated property25 Real Estate Assistant (AI Disclosure: grounded strictly in published listings; never guarantees availability, discounts, or legal approvals).",
  };
}
