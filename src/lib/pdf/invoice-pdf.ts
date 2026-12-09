import type { BillingCreditNoteDoc, BillingInvoiceDoc } from "@/models/Monetization";

/**
 * property25 — Zero-Dependency Printable PDF 1.4 Generator for Invoices & Credit Notes
 * (BE-09 Phases 34 & 35).
 *
 * Produces a valid, printable `%PDF-1.4` binary buffer using standard Type1 Helvetica fonts.
 * Clearly marks non-final documents as "DRAFT / NON-FINAL — NOT A STATUTORY TAX INVOICE"
 * whenever seller identity or verified GST registration is incomplete.
 */

function escapePdfText(input: string): string {
  // Strip non-ASCII glyphs cleanly so PDF WinAnsiEncoding never corrupts currency/symbols
  const ascii = input
    .replaceAll("₹", "INR ")
    .replaceAll("–", "-")
    .replaceAll("—", "-")
    .replaceAll("·", " | ")
    .replace(/[^\x20-\x7E]/g, "");
  return ascii
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatPaiseAsInr(paise: number, currency = "INR"): string {
  const value = (paise / 100).toFixed(2);
  return `${currency} ${value}`;
}

function formatDateIso(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toISOString().slice(0, 10);
}

function buildSinglePagePdfBuffer(commands: string[]): Buffer {
  const streamBody = commands.join("\n");
  const streamBytes = Buffer.byteLength(streamBody, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n";
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let currentOffset = Buffer.byteLength(header, "utf8");

  for (const obj of objects) {
    offsets.push(currentOffset);
    parts.push(obj);
    currentOffset += Buffer.byteLength(obj, "utf8");
  }

  const xrefOffset = currentOffset;
  parts.push(`xref\n0 ${objects.length + 1}\n`);
  parts.push("0000000000 65535 f \n");
  for (let i = 1; i <= objects.length; i++) {
    const off = String(offsets[i] ?? 0).padStart(10, "0");
    parts.push(`${off} 00000 n \n`);
  }

  parts.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return Buffer.from(parts.join(""), "utf8");
}

function drawText(
  x: number,
  y: number,
  text: string,
  options?: { bold?: boolean; size?: number; gray?: number }
): string {
  const font = options?.bold ? "/F2" : "/F1";
  const size = options?.size ?? 10;
  const gray = options?.gray ?? 0.08;
  return `${gray.toFixed(2)} g BT ${font} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`;
}

function drawLine(x1: number, y1: number, x2: number, y2: number): string {
  return `0.82 G 0.7 w ${x1} ${y1} m ${x2} ${y2} l S`;
}

export function renderInvoicePdfBuffer(invoice: BillingInvoiceDoc): Buffer {
  const cmds: string[] = [];

  // Top Header Band
  cmds.push("0.07 0.14 0.25 rg 0 772 595 70 re f");
  cmds.push("1 1 1 rg");
  cmds.push(
    `BT /F2 17 Tf 40 812 Td (${escapePdfText(invoice.sellerSnapshot.tradeName || "PROPERTY25")}) Tj ET`
  );
  const docHeading = invoice.isComplianceFinal
    ? "TAX INVOICE (GST)"
    : "DRAFT BILLING STATEMENT (NON-FINAL)";
  cmds.push(
    `BT /F2 11 Tf 40 792 Td (${escapePdfText(docHeading)}) Tj ET`
  );
  cmds.push(
    `BT /F1 9 Tf 380 812 Td (${escapePdfText(`Doc No: ${invoice.invoiceNumber}`)}) Tj ET`
  );
  cmds.push(
    `BT /F1 9 Tf 380 796 Td (${escapePdfText(`Issue Date: ${formatDateIso(invoice.issuedAt)}`)}) Tj ET`
  );
  cmds.push(
    `BT /F1 9 Tf 380 782 Td (${escapePdfText(`FY: ${invoice.financialYear} | Status: ${invoice.status}`)}) Tj ET`
  );

  let y = 746;

  // Draft warning banner when non-final
  if (!invoice.isComplianceFinal) {
    cmds.push("0.99 0.95 0.88 rg 40 722 515 34 re f");
    cmds.push(
      drawText(
        48,
        742,
        "DRAFT / NON-FINAL DOCUMENT - PENDING LEGAL SELLER IDENTITY & GST REVIEW",
        { bold: true, size: 9, gray: 0.2 }
      )
    );
    cmds.push(
      drawText(
        48,
        729,
        "Do not use for Input Tax Credit (ITC) claims until verified GSTIN and CA sign-off are configured.",
        { size: 8, gray: 0.25 }
      )
    );
    y = 702;
  }

  // Seller & Buyer Columns
  cmds.push(drawText(40, y, "SUPPLIER / SELLER", { bold: true, size: 9, gray: 0.35 }));
  cmds.push(drawText(315, y, "RECIPIENT / BUYER", { bold: true, size: 9, gray: 0.35 }));
  y -= 15;

  cmds.push(
    drawText(
      40,
      y,
      invoice.sellerSnapshot.legalName ?? "Legal Seller Name Not Configured",
      { bold: true, size: 10 }
    )
  );
  cmds.push(
    drawText(
      315,
      y,
      invoice.buyerSnapshot.organizationName || invoice.buyerSnapshot.name,
      { bold: true, size: 10 }
    )
  );
  y -= 14;

  cmds.push(
    drawText(
      40,
      y,
      (invoice.sellerSnapshot.address ?? "Billing address pending configuration").slice(0, 52),
      { size: 8.5, gray: 0.25 }
    )
  );
  cmds.push(
    drawText(
      315,
      y,
      (invoice.buyerSnapshot.billingAddress ?? invoice.buyerSnapshot.email ?? "Address on file").slice(0, 52),
      { size: 8.5, gray: 0.25 }
    )
  );
  y -= 13;

  cmds.push(
    drawText(
      40,
      y,
      `GSTIN: ${invoice.sellerSnapshot.gstin ?? "Not Registered / Pending"} | State: ${invoice.sellerSnapshot.stateName ?? "Unconfigured"} (${invoice.sellerSnapshot.stateCode ?? "--"})`,
      { size: 8.5, gray: 0.25 }
    )
  );
  cmds.push(
    drawText(
      315,
      y,
      `GSTIN: ${invoice.buyerSnapshot.gstin ?? "Unregistered"} | PoS: ${invoice.placeOfSupplyStateName ?? "Unconfigured"} (${invoice.placeOfSupplyStateCode ?? "--"})`,
      { size: 8.5, gray: 0.25 }
    )
  );
  y -= 13;

  cmds.push(
    drawText(
      40,
      y,
      `Supply Type: ${invoice.supplyType} | Reverse Charge: ${invoice.reverseChargeApplicable ? "Yes" : "No"}`,
      { size: 8.5, gray: 0.25 }
    )
  );
  cmds.push(
    drawText(
      315,
      y,
      `Payment Ref: ${invoice.paymentReference ?? "Pending Payment Verification"}`,
      { size: 8.5, gray: 0.25 }
    )
  );

  y -= 20;
  cmds.push(drawLine(40, y, 555, y));
  y -= 16;

  // Table Header
  cmds.push(drawText(40, y, "Description", { bold: true, size: 9 }));
  cmds.push(drawText(265, y, "SAC", { bold: true, size: 9 }));
  cmds.push(drawText(315, y, "Qty", { bold: true, size: 9 }));
  cmds.push(drawText(355, y, "Taxable", { bold: true, size: 9 }));
  cmds.push(drawText(435, y, "Tax", { bold: true, size: 9 }));
  cmds.push(drawText(495, y, "Total", { bold: true, size: 9 }));
  y -= 8;
  cmds.push(drawLine(40, y, 555, y));
  y -= 16;

  for (const item of invoice.lineItems.slice(0, 12)) {
    const itemTax = item.cgstAmountPaise + item.sgstAmountPaise + item.igstAmountPaise;
    cmds.push(drawText(40, y, item.description.slice(0, 42), { size: 8.5 }));
    cmds.push(drawText(265, y, item.sacCode ?? "--", { size: 8.5 }));
    cmds.push(drawText(318, y, String(item.quantity), { size: 8.5 }));
    cmds.push(drawText(355, y, formatPaiseAsInr(item.taxableAmountPaise, invoice.currency), { size: 8.5 }));
    cmds.push(drawText(435, y, formatPaiseAsInr(itemTax, invoice.currency), { size: 8.5 }));
    cmds.push(drawText(495, y, formatPaiseAsInr(item.lineTotalPaise, invoice.currency), { size: 8.5 }));
    y -= 16;
  }

  y -= 8;
  cmds.push(drawLine(40, y, 555, y));
  y -= 20;

  // Totals Summary
  const summaryRows: Array<[string, string, boolean?]> = [
    ["Taxable Subtotal", formatPaiseAsInr(invoice.taxableAmountPaise, invoice.currency)],
    ["CGST", formatPaiseAsInr(invoice.cgstTotalPaise, invoice.currency)],
    ["SGST / UTGST", formatPaiseAsInr(invoice.sgstTotalPaise, invoice.currency)],
    ["IGST", formatPaiseAsInr(invoice.igstTotalPaise, invoice.currency)],
    ["Total Tax", formatPaiseAsInr(invoice.totalTaxPaise, invoice.currency)],
    ["Grand Total Payable", formatPaiseAsInr(invoice.grandTotalPaise, invoice.currency), true],
  ];

  for (const [label, val, bold] of summaryRows) {
    cmds.push(drawText(340, y, label, { bold, size: bold ? 10 : 9 }));
    cmds.push(drawText(470, y, val, { bold, size: bold ? 10 : 9 }));
    y -= bold ? 18 : 14;
  }

  // Disclaimers footer
  y -= 18;
  cmds.push(drawLine(40, y, 555, y));
  y -= 16;
  cmds.push(drawText(40, y, "COMPLIANCE & RETENTION NOTES", { bold: true, size: 8.5, gray: 0.35 }));
  y -= 13;

  const notes =
    invoice.complianceDisclaimers.length > 0
      ? invoice.complianceDisclaimers
      : ["Electronically generated document by property25 billing system."];

  for (const note of notes.slice(0, 5)) {
    cmds.push(drawText(40, y, `- ${note.slice(0, 95)}`, { size: 8, gray: 0.3 }));
    y -= 12;
  }

  cmds.push(
    drawText(
      40,
      48,
      "property25 Billing Engine | Retain records per CGST Act Section 36 (72 months from annual return due date).",
      { size: 7.5, gray: 0.45 }
    )
  );

  return buildSinglePagePdfBuffer(cmds);
}

export function renderCreditNotePdfBuffer(creditNote: BillingCreditNoteDoc): Buffer {
  const cmds: string[] = [];
  cmds.push("0.07 0.14 0.25 rg 0 772 595 70 re f");
  cmds.push("1 1 1 rg");
  cmds.push("BT /F2 16 Tf 40 812 Td (PROPERTY25 - CREDIT NOTE) Tj ET");
  cmds.push(
    `BT /F1 9.5 Tf 40 792 Td (${escapePdfText(creditNote.isComplianceFinal ? "GST CREDIT NOTE (RULE 53)" : "DRAFT CREDIT NOTE (NON-FINAL)")}) Tj ET`
  );
  cmds.push(
    `BT /F1 9 Tf 370 812 Td (${escapePdfText(`Credit Note: ${creditNote.creditNoteNumber}`)}) Tj ET`
  );
  cmds.push(
    `BT /F1 9 Tf 370 796 Td (${escapePdfText(`Issue Date: ${formatDateIso(creditNote.issuedAt)}`)}) Tj ET`
  );

  let y = 735;
  cmds.push(drawText(40, y, `Original Invoice Number: ${creditNote.originalInvoiceNumber}`, { bold: true, size: 10 }));
  y -= 16;
  cmds.push(drawText(40, y, `Original Invoice Date: ${formatDateIso(creditNote.originalInvoiceDate)}`, { size: 9.5 }));
  y -= 16;
  cmds.push(drawText(40, y, `Refund Reference: ${creditNote.refundId}`, { size: 9.5 }));
  y -= 16;
  cmds.push(drawText(40, y, `Adjustment Reason: ${creditNote.reason.slice(0, 88)}`, { size: 9.5 }));
  y -= 26;
  cmds.push(drawLine(40, y, 555, y));
  y -= 20;

  cmds.push(drawText(40, y, `Taxable Adjustment: ${formatPaiseAsInr(creditNote.taxableAdjustmentPaise, creditNote.currency)}`, { size: 10 }));
  y -= 15;
  cmds.push(drawText(40, y, `CGST Adjustment: ${formatPaiseAsInr(creditNote.cgstAdjustmentPaise, creditNote.currency)}`, { size: 10 }));
  y -= 15;
  cmds.push(drawText(40, y, `SGST Adjustment: ${formatPaiseAsInr(creditNote.sgstAdjustmentPaise, creditNote.currency)}`, { size: 10 }));
  y -= 15;
  cmds.push(drawText(40, y, `IGST Adjustment: ${formatPaiseAsInr(creditNote.igstAdjustmentPaise, creditNote.currency)}`, { size: 10 }));
  y -= 20;
  cmds.push(drawText(40, y, `Total Credit Amount: ${formatPaiseAsInr(creditNote.totalCreditPaise, creditNote.currency)}`, { bold: true, size: 11 }));

  return buildSinglePagePdfBuffer(cmds);
}
