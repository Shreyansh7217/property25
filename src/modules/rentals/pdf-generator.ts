import { createHash } from "node:crypto";
import type { AgreementWorkflowStatus } from "@/models/RentalManagement";
import { getIndiaRentalJurisdictionGuidance } from "@/modules/rentals/jurisdiction-and-providers";

/**
 * property25 — BE-12 Controlled Rent Agreement Template Engine &
 * Standards-Compliant Zero-Dependency PDF 1.4 Binary Generator (Phases 15, 20, 21, 28).
 *
 * SECURITY & LEGAL HONESTY:
 * - Safe text sanitization & PDF string escaping (`(`, `)`, `\\`, ASCII normalization).
 * - Draft documents ALWAYS carry a prominent "DRAFT — NOT LEGALLY EXECUTED OR REGISTERED" banner.
 * - NEVER fabricates e-stamp certificates, Sub-Registrar seals, or digital signatures.
 * - Rent receipt generator refuses to generate confirmed receipts for unpaid/unverified entries.
 */

export interface AgreementClauseSection {
  sectionKey: string;
  heading: string;
  body: string;
}

export function buildControlledAgreementClauses(input: {
  templateCode: "TEMPLATE_IN_RES_V1" | "TEMPLATE_IN_LEAVE_LICENSE_V1";
  propertyTitle: string;
  jurisdictionCity: string;
  jurisdictionState: string;
  landlordNames: string[];
  tenantNames: string[];
  leaseStartDate: string;
  leaseEndDate: string;
  durationMonths: number;
  monthlyRentInr: number;
  rentDueDay: number;
  securityDepositInr: number;
  maintenanceResponsibility: string;
  noticePeriodDays: number;
  lockInMonths: number;
  additionalClauses?: Array<{ heading: string; body: string }>;
}): AgreementClauseSection[] {
  const guidance = getIndiaRentalJurisdictionGuidance(
    input.jurisdictionState,
    input.durationMonths
  );
  const rentStr = `INR ${Math.round(input.monthlyRentInr).toLocaleString("en-IN")}`;
  const depStr = `INR ${Math.round(input.securityDepositInr).toLocaleString("en-IN")}`;
  const docTitle =
    input.templateCode === "TEMPLATE_IN_LEAVE_LICENSE_V1"
      ? "Leave and License Agreement Draft"
      : "Residential Rental Agreement Draft";

  const sections: AgreementClauseSection[] = [
    {
      sectionKey: "PARTIES",
      heading: `1. Parties (${docTitle})`,
      body: `Landlord / Licensor(s): ${input.landlordNames.join(", ") || "Authorized Property Owner"}. Tenant / Licensee(s): ${input.tenantNames.join(", ") || "Pending Tenant Onboarding Verification"}.`,
    },
    {
      sectionKey: "PROPERTY_DESCRIPTION",
      heading: "2. Scheduled Demised Premises",
      body: `Property: ${input.propertyTitle}. Jurisdiction: ${input.jurisdictionCity}, ${input.jurisdictionState}, India. Parties must verify complete municipal address, survey/flat number, and title records prior to execution.`,
    },
    {
      sectionKey: "TENANCY_DURATION",
      heading: "3. Term & Duration",
      body: `Commencing on ${input.leaseStartDate} and ending on ${input.leaseEndDate} (approx. ${input.durationMonths} month(s)), governed by canonical property jurisdiction date (Asia/Kolkata).`,
    },
    {
      sectionKey: "MONTHLY_RENT",
      heading: "4. Monthly Rent / License Fee",
      body: `Monthly Rent: ${rentStr} payable monthly on or before day ${input.rentDueDay} of each calendar month.`,
    },
    {
      sectionKey: "SECURITY_DEPOSIT",
      heading: "5. Refundable Security Deposit",
      body: `Agreed Refundable Security Deposit: ${depStr}, tracked separately from monthly rent and refundable upon peaceful handover subject only to documented and agreed deductions.`,
    },
    {
      sectionKey: "PAYMENT_TERMS",
      heading: "6. Payment Terms & Receipts",
      body: "Payments should be remitted through traceable banking channels. Scheduled charges do not constitute proof of payment; confirmed receipts are issued only against verified payment records.",
    },
    {
      sectionKey: "MAINTENANCE",
      heading: "7. Maintenance Responsibility",
      body: input.maintenanceResponsibility,
    },
    {
      sectionKey: "RENEWAL",
      heading: "8. Renewal & Extension",
      body: "Any renewal or revision of rent requires mutual written consent and a separate executed renewal or addendum document. Executed agreements cannot be unilaterally overwritten.",
    },
    {
      sectionKey: "TERMINATION",
      heading: "9. Notice Period & Termination",
      body: `Lock-in Period: ${input.lockInMonths} month(s). Standard Termination Notice Period: ${input.noticePeriodDays} calendar days in writing by either party.`,
    },
    {
      sectionKey: "JURISDICTION_DISCLOSURE",
      heading: "10. Statutory & Jurisdiction Review Notice (REQUIRES LEGAL REVIEW)",
      body: `${guidance.statutoryCitation}. ${guidance.advisoryNote} ${guidance.electronicExecutionCaveat}`,
    },
    {
      sectionKey: "SIGNATURES",
      heading: "11. Execution & Signatures Placeholder",
      body: "UNSIGNED DRAFT PLACEHOLDER — No electronic signature, physical witness attestation, e-stamp certificate, or Sub-Registrar registration is attached to this draft.",
    },
  ];

  for (let i = 0; i < (input.additionalClauses?.length ?? 0); i++) {
    const extra = input.additionalClauses![i]!;
    sections.push({
      sectionKey: `CUSTOM_${i + 1}`,
      heading: `${12 + i}. ${extra.heading}`,
      body: extra.body,
    });
  }

  return sections;
}

export function computeAgreementContentHash(
  clauses: readonly AgreementClauseSection[]
): string {
  const canonical = JSON.stringify(
    clauses.map((c) => ({
      sectionKey: c.sectionKey,
      heading: c.heading,
      body: c.body,
    }))
  );
  return createHash("sha256").update(canonical).digest("hex");
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars = 84): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

/**
 * Generates a valid, paginated, black-and-white-friendly PDF 1.4 binary buffer
 * using built-in Type1 Helvetica / Helvetica-Bold fonts (zero external dependencies).
 */
export function buildSimplePaginatedPdf(input: {
  title: string;
  statusBanner: string;
  referenceLine: string;
  sections: Array<{ heading: string; body: string }>;
  footerLine: string;
}): Buffer {
  type DrawLine = { text: string; bold: boolean; size: number; spaceAfter: number };
  const allLines: DrawLine[] = [];

  allLines.push({ text: input.statusBanner, bold: true, size: 11, spaceAfter: 8 });
  allLines.push({ text: input.title, bold: true, size: 15, spaceAfter: 6 });
  allLines.push({ text: input.referenceLine, bold: false, size: 9, spaceAfter: 14 });

  for (const sec of input.sections) {
    for (const hLine of wrapLine(sec.heading, 78)) {
      allLines.push({ text: hLine, bold: true, size: 10.5, spaceAfter: 4 });
    }
    for (const bLine of wrapLine(sec.body, 88)) {
      allLines.push({ text: bLine, bold: false, size: 9.5, spaceAfter: 3 });
    }
    allLines.push({ text: "", bold: false, size: 9, spaceAfter: 7 });
  }

  // Paginate onto Letter/A4 safe area (595 x 842 pt, margins 50pt)
  const pages: DrawLine[][] = [];
  let currentPage: DrawLine[] = [];
  let yCursor = 790;
  for (const line of allLines) {
    const needed = line.size + line.spaceAfter;
    if (yCursor - needed < 70 && currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [];
      yCursor = 790;
    }
    currentPage.push(line);
    yCursor -= needed;
  }
  if (currentPage.length > 0) pages.push(currentPage);

  // Build PDF objects:
  // 1: Catalog, 2: Pages, 3: Font Regular (Helvetica), 4: Font Bold (Helvetica-Bold)
  // For each page i: obj (5 + 2*i) = Page, obj (6 + 2*i) = Content Stream
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(5 + i * 2);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`
  );
  objects.push(
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`
  );
  objects.push(
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`
  );

  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const pageLines = pages[pIdx]!;
    const pageObjId = 5 + pIdx * 2;
    const streamObjId = 6 + pIdx * 2;

    const ops: string[] = [];
    let y = 790;
    for (const ln of pageLines) {
      if (ln.text) {
        ops.push("BT");
        ops.push(`${ln.bold ? "/F2" : "/F1"} ${ln.size} Tf`);
        ops.push(`50 ${y.toFixed(1)} Td`);
        ops.push(`(${sanitizePdfText(ln.text)}) Tj`);
        ops.push("ET");
      }
      y -= ln.size + ln.spaceAfter;
    }

    // Footer with page number
    const footer = `${input.footerLine} | Page ${pIdx + 1} of ${pages.length}`;
    ops.push("BT");
    ops.push("/F1 8 Tf");
    ops.push("50 38 Td");
    ops.push(`(${sanitizePdfText(footer)}) Tj`);
    ops.push("ET");

    const streamContent = ops.join("\n");
    const streamBytes = Buffer.byteLength(streamContent, "utf8");

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamObjId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${streamObjId} 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

export function generateAgreementDraftPdfBuffer(input: {
  agreementId: string;
  tenancyId: string;
  versionNumber: number;
  status: AgreementWorkflowStatus;
  jurisdictionState: string;
  contentHashSha256: string;
  clauses: readonly AgreementClauseSection[];
}): { pdfBuffer: Buffer; sha256Hash: string } {
  const isDraft = input.status !== "EXECUTED_RECORDED";
  const statusBanner = isDraft
    ? `STATUS: ${input.status} — DRAFT DOCUMENT ONLY (NOT LEGALLY EXECUTED, STAMPED, OR REGISTERED)`
    : "STATUS: EXECUTED RECORD — VERIFY ORIGINAL STAMP & REGISTRATION CERTIFICATE SEPARATELY";

  const pdfBuffer = buildSimplePaginatedPdf({
    title: "PROPERTY25 — RENTAL AGREEMENT DOCUMENT",
    statusBanner,
    referenceLine: `Agreement ID: ${input.agreementId} | Tenancy: ${input.tenancyId} | Version: v${input.versionNumber} | State: ${input.jurisdictionState} | Hash: ${input.contentHashSha256.slice(0, 16)}`,
    sections: input.clauses.map((c) => ({ heading: c.heading, body: c.body })),
    footerLine:
      "property25 Rental Management Foundation (Draft/Reference Copy - Verify Statutory Registration Independently)",
  });

  const sha256Hash = createHash("sha256").update(pdfBuffer).digest("hex");
  return { pdfBuffer, sha256Hash };
}

export function generateRentReceiptPdfBuffer(input: {
  receiptNumber: string;
  tenancyId: string;
  propertyTitle: string;
  landlordName: string;
  tenantName: string;
  periodLabel: string;
  amountReceivedInr: number;
  paymentDate: string;
  paymentMethod: string;
  verificationSource: "PAYMENT_GATEWAY_VERIFIED" | "MANUAL_OWNER_VERIFIED";
  externalReference: string | null;
}): { pdfBuffer: Buffer; sha256Hash: string } {
  const pdfBuffer = buildSimplePaginatedPdf({
    title: "PROPERTY25 — RENT PAYMENT RECEIPT",
    statusBanner:
      input.verificationSource === "PAYMENT_GATEWAY_VERIFIED"
        ? "PAYMENT SOURCE: AUTHORITATIVE PAYMENT GATEWAY VERIFIED"
        : "PAYMENT SOURCE: MANUAL OFFLINE PAYMENT RECORDED BY AUTHORIZED OWNER",
    referenceLine: `Receipt No: ${input.receiptNumber} | Tenancy: ${input.tenancyId} | Payment Date: ${input.paymentDate}`,
    sections: [
      {
        heading: "Receipt Particulars",
        body: `Received INR ${Math.round(input.amountReceivedInr).toLocaleString("en-IN")} from Tenant (${input.tenantName}) towards Rent Period ${input.periodLabel} for Property: ${input.propertyTitle}.`,
      },
      {
        heading: "Receiver & Method",
        body: `Landlord / Authorized Receiver: ${input.landlordName}. Payment Method: ${input.paymentMethod}. Reference: ${input.externalReference || "Not provided"}.`,
      },
      {
        heading: "Tax & Compliance Disclosure",
        body: "property25 does not invent landlord PAN/GST registration details or verify tax filings. Retain bank statements and consult a Chartered Accountant for HRA or Section 195 NRI TDS compliance.",
      },
    ],
    footerLine: `property25 Rent Receipt (${input.verificationSource})`,
  });

  const sha256Hash = createHash("sha256").update(pdfBuffer).digest("hex");
  return { pdfBuffer, sha256Hash };
}
