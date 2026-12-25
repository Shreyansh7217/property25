# 04 — Final Property Workspace Creative Direction

## 1. Selected Concept: Concept C — Signature Property25 Inventory

Concept C combines the **architectural authority of Property25's locked brand palette** with the **operational speed of Shopify Admin, Attio, and Property Finder Manager**.

### Locked Brand Palette Enforcement
- **Burgundy Prime (`#6B0F29`):** Primary CTAs (`+ Add Property`, `Manage`, `Resubmit for Review`, active tab underline, cover badge, asking price emphasis in cockpit).
- **Slate Blue (`#2F4A64`):** Secondary architectural metadata, category/type sub-labels, and neutral icon anchors.
- **Soft Gray (`#D5D9DD`):** Subtle 1px card, table, and divider hairlines.
- **Ivory Creme (`#F8F4EA` / `#F8F6F1` broker canvas):** Quiet non-fatiguing operational surface letting real property photography carry visual warmth.
- **Deep Slate (`#1E2936`):** Primary typography and high-contrast `bg-[#1E2936]/85` photo-count/lightbox overlay badges.

---

## 2. Visual Hierarchy & Anti-Template Discipline

- **Zero hardcoded legacy `#6B1D2F` hex overrides:** Replaced completely with semantic design tokens under `.property25-broker-shell` extending `.property25-theme` (including on all Radix portals: `DropdownMenuContent`, `PopoverContent`, `AlertDialogContent`, `DialogContent`, `SheetContent`).
- **Photography-first restraint:** No decorative stock photography is ever substituted for missing property photos; listings without cover images show an honest ivory architectural placeholder (`No cover photograph`) with a sharp `#1E2936` `0` media count badge.
- **Tabular numeric alignment:** All prices (`₹5.4 Cr`), views (`1,290`), enquiries (`38`), saves (`91`), counts, and IST dates use `tabular-nums` for instant vertical scanning.
- **Strict Tailwind CSS 3.4 compliance:** Verified by `tests/ui08-production-readiness.test.tsx` (zero Tailwind v4 utility classes, zero `text-secondary`).
