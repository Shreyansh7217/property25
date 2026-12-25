#!/usr/bin/env node
/**
 * Property25 — Design System Token & WCAG 2.2 AA Contrast Governance Validator
 * Verifies:
 * 1. Exact 5 permanently approved brand hex values remain intact.
 * 2. All semantic foreground/background & non-text UI boundary pairs meet WCAG 2.2 AA.
 * 3. Zero Tailwind CSS v4-only classes exist inside src/design-system/.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const primitivesCss = fs.readFileSync(path.join(ROOT, "src/design-system/styles/primitives.css"), "utf8");
const semanticCss = fs.readFileSync(path.join(ROOT, "src/design-system/styles/semantic.css"), "utf8");

function parseVars(css) {
  const map = {};
  for (const m of css.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    map[m[1]] = m[2].trim();
  }
  return map;
}

const vars = { ...parseVars(primitivesCss), ...parseVars(semanticCss) };
function resolveHex(tokenOrHex, depth = 0) {
  if (depth > 8) throw new Error(`Circular token reference: ${tokenOrHex}`);
  if (tokenOrHex.startsWith("#")) return tokenOrHex.toUpperCase();
  const raw = vars[tokenOrHex];
  if (!raw) throw new Error(`Missing CSS token: --${tokenOrHex}`);
  const ref = raw.match(/^var\(--([\w-]+)\)$/);
  if (ref) return resolveHex(ref[1], depth + 1);
  if (raw.startsWith("#")) return raw.toUpperCase();
  throw new Error(`Token --${tokenOrHex} resolved to non-hex value: ${raw}`);
}

function luminance(hex) {
  const parts = [hex.slice(1, 3), hex.slice(3, 5), hex.slice(5, 7)].map((c) => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
}

function contrast(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// 1. Check exact locked 5 brand colors
const expectedBrand = {
  "brand-burgundy": "#6B0F29",
  "brand-slate-blue": "#2F4A64",
  "brand-soft-gray": "#D5D9DD",
  "brand-ivory": "#F8F4EA",
  "brand-deep-slate": "#1E2936",
};

let failures = 0;
console.log("=== 1. LOCKED BRAND PALETTE CHECK ===");
for (const [tok, hex] of Object.entries(expectedBrand)) {
  const actual = resolveHex(tok);
  const ok = actual === hex;
  if (!ok) failures++;
  console.log(`  [${ok ? "PASS" : "FAIL"}] --${tok}: ${actual} (expected ${hex})`);
}

// 2. WCAG 2.2 AA Contrast Audit
const pairs = [
  ["text-primary", "surface-page", 4.5, "Primary text / prices on White"],
  ["text-primary", "surface-warm-brand", 4.5, "Primary text / headings on Ivory Creme"],
  ["text-primary", "surface-muted-neutral", 4.5, "Primary text on Muted Neutral"],
  ["text-secondary", "surface-page", 4.5, "Secondary body copy on White"],
  ["text-secondary", "surface-warm-brand", 4.5, "Secondary body copy on Ivory Creme"],
  ["text-muted", "surface-page", 4.5, "Muted captions / placeholders on White"],
  ["text-muted", "surface-warm-brand", 4.5, "Muted captions on Ivory Creme"],
  ["text-muted", "surface-muted-neutral", 4.5, "Muted labels on Spec Box"],
  ["text-link", "surface-page", 4.5, "Slate Blue link on White"],
  ["text-link-hover", "surface-page", 4.5, "Burgundy link hover on White"],
  ["action-primary-foreground", "action-primary", 4.5, "Primary Button (White on Burgundy)"],
  ["action-primary-foreground", "action-primary-hover", 4.5, "Primary Button Hover"],
  ["action-primary-foreground", "action-primary-pressed", 4.5, "Primary Button Pressed"],
  ["action-secondary-foreground", "action-secondary", 4.5, "Secondary Button (White on Slate Blue)"],
  ["action-secondary-foreground", "action-secondary-hover", 4.5, "Secondary Button Hover"],
  ["action-outline-foreground", "action-outline", 4.5, "Outline Button text on White"],
  ["action-disabled-foreground", "action-disabled", 4.5, "Disabled Button label on Soft Gray"],
  ["brand-burgundy", "surface-selected", 4.5, "Selected tab/chip Burgundy on Burgundy Tint"],
  ["text-inverse", "surface-dark", 4.5, "Footer White text on Deep Slate"],
  ["text-inverse-muted", "surface-dark", 4.5, "Footer Soft Gray text on Deep Slate"],
  ["status-success", "status-success-background", 4.5, "Success badge text on Success tint"],
  ["status-success", "surface-page", 4.5, "Success text on White"],
  ["status-warning", "status-warning-background", 4.5, "Warning badge text on Warning tint"],
  ["status-error", "status-error-background", 4.5, "Error badge / inline error on Error tint"],
  ["status-error", "surface-page", 4.5, "Error message text on White"],
  ["status-info", "status-info-background", 4.5, "Info badge text on Info tint"],
  ["border-strong-hex", "surface-page", 3.0, "Input boundary on White (WCAG 1.4.11)"],
  ["border-strong-hex", "surface-warm-brand", 3.0, "Input boundary on Ivory (WCAG 1.4.11)"],
  ["focus-ring", "surface-page", 3.0, "Focus indicator on White (WCAG 2.4.13)"],
  ["focus-ring", "surface-warm-brand", 3.0, "Focus indicator on Ivory (WCAG 2.4.13)"],
];

console.log("\n=== 2. WCAG 2.2 AA CONTRAST REPORT (30 PAIRS) ===");
const reportRows = [];
for (const [fgTok, bgTok, min, label] of pairs) {
  const fgHex = resolveHex(fgTok);
  const bgHex = resolveHex(bgTok);
  const ratio = contrast(fgHex, bgHex);
  const ok = ratio >= min;
  if (!ok) failures++;
  reportRows.push({ label, fgTok, fgHex, bgTok, bgHex, ratio: Number(ratio.toFixed(2)), min, pass: ok });
  console.log(`  [${ok ? "PASS" : "FAIL"}] ${ratio.toFixed(2)}:1 (min ${min}:1) | ${label} (${fgHex} on ${bgHex})`);
}

// 3. Scan src/design-system/ for disallowed Tailwind v4 utilities
console.log("\n=== 3. TAILWIND 3.4 COMPATIBILITY SCAN ===");
const tw4Pattern = /\b(?:shadow-xs|outline-hidden|rounded-xs|bg-linear-to-|border-\(--|w-\(--|h-\(--)/g;
function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(css|ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}
let tw4Hits = 0;
for (const file of walk(path.join(ROOT, "src/design-system"))) {
  const content = fs.readFileSync(file, "utf8");
  if (file.endsWith("third-party.ts")) continue; // Normalization map intentionally lists TW4 strings
  const matches = content.match(tw4Pattern);
  if (matches) {
    tw4Hits += matches.length;
    failures++;
    console.log(`  [FAIL] ${path.relative(ROOT, file)}: found TW4 tokens ${matches.join(", ")}`);
  }
}
if (tw4Hits === 0) console.log("  [PASS] Zero Tailwind v4-only syntax found in src/design-system/");

fs.writeFileSync(
  "/Users/sumitthakur/.gemini/antigravity/brain/b7a48e09-465e-4d0d-a29a-2cbd723028d9/scratch/contrast-validation-report.json",
  JSON.stringify({ checkedAt: new Date().toISOString(), failures, totalPairs: reportRows.length, rows: reportRows }, null, 2)
);

console.log(`\nSUMMARY: ${failures === 0 ? "ALL CHECKS PASSED" : failures + " FAILURE(S)"}`);
process.exit(failures === 0 ? 0 : 1);
