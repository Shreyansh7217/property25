/**
 * Official property25 Native Design System Tokens (BE-14 Phase 11 & 53)
 * Mirrors the approved property25 visual identity (deep slate navy, royal blue accent,
 * emerald trust indicators, crisp neutral canvas — zero BhumiSetu / zero red theme).
 */

export const Colors = {
  brandNavy: "#0F172A",
  brandPrimary: "#1D4ED8",
  brandPrimaryLight: "#EFF6FF",
  brandPrimaryBorder: "#BFDBFE",
  trustEmerald: "#047857",
  trustEmeraldLight: "#ECFDF5",
  warningAmber: "#B45309",
  warningAmberLight: "#FFFBEB",
  danger: "#B91C1C",
  dangerLight: "#FEF2F2",
  background: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceMuted: "#F1F5F9",
  border: "#E2E8F0",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B",
  white: "#FFFFFF",
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const TouchTarget = {
  minHeight: 44,
  minWidth: 44,
} as const;
