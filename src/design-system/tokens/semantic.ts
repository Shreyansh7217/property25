/**
 * Property25 — Semantic Design Tokens (Colors, Typography, Spacing, Layout, Radius, Elevation, Motion, Layers, Density)
 * Consumed by tailwind.config.ts, globals.css, design-system foundations, and validation scripts.
 */

import { PRIMITIVE_COLORS } from "./primitives";

export const SEMANTIC_COLORS = {
  action: {
    primary: PRIMITIVE_COLORS.burgundyScale[700],
    primaryHover: PRIMITIVE_COLORS.burgundyScale[800],
    primaryPressed: PRIMITIVE_COLORS.burgundyScale[900],
    primaryForeground: PRIMITIVE_COLORS.neutralWhite,
    secondary: PRIMITIVE_COLORS.slateBlueScale[700],
    secondaryHover: PRIMITIVE_COLORS.slateBlueScale[800],
    secondaryPressed: PRIMITIVE_COLORS.slateBlueScale[900],
    secondaryForeground: PRIMITIVE_COLORS.neutralWhite,
    outline: PRIMITIVE_COLORS.neutralWhite,
    outlineForeground: PRIMITIVE_COLORS.neutralScale[900],
    disabled: PRIMITIVE_COLORS.neutralScale[200],
    disabledForeground: PRIMITIVE_COLORS.neutralScale[700],
  },
  text: {
    primary: PRIMITIVE_COLORS.neutralScale[900], // Deep Slate #1E2936
    secondary: PRIMITIVE_COLORS.neutralScale[700], // #3E4D5D
    muted: PRIMITIVE_COLORS.neutralScale[600], // #546373 (WCAG AA >= 5.7:1 on White & Ivory)
    inverse: PRIMITIVE_COLORS.neutralWhite,
    inverseMuted: PRIMITIVE_COLORS.neutralScale[200],
    link: PRIMITIVE_COLORS.slateBlueScale[700],
    linkHover: PRIMITIVE_COLORS.burgundyScale[700],
    disabled: PRIMITIVE_COLORS.neutralScale[600],
  },
  surface: {
    page: PRIMITIVE_COLORS.neutralWhite,
    card: PRIMITIVE_COLORS.neutralWhite,
    raised: PRIMITIVE_COLORS.neutralWhite,
    warm: PRIMITIVE_COLORS.ivoryScale[100], // Exact Ivory Creme #F8F4EA
    muted: PRIMITIVE_COLORS.neutralScale[100], // #F0F2F4
    selected: PRIMITIVE_COLORS.burgundyScale[100], // #F7ECEF
    brand: PRIMITIVE_COLORS.burgundyScale[700],
    secondaryBrand: PRIMITIVE_COLORS.slateBlueScale[700],
    dark: PRIMITIVE_COLORS.neutralScale[900], // Exact Deep Slate #1E2936
    overlay: "rgba(30, 41, 54, 0.54)",
  },
  border: {
    default: PRIMITIVE_COLORS.neutralScale[200], // Exact Soft Gray #D5D9DD
    subtle: "#E8ECEF",
    strong: PRIMITIVE_COLORS.neutralScale[500], // #738190 (>= 3.5:1 non-text input boundary on White & Ivory)
    interactive: PRIMITIVE_COLORS.slateBlueScale[700],
    selected: PRIMITIVE_COLORS.burgundyScale[700],
    focus: PRIMITIVE_COLORS.burgundyScale[700],
  },
  status: {
    success: PRIMITIVE_COLORS.status.success,
    successBackground: PRIMITIVE_COLORS.status.successBg,
    warning: PRIMITIVE_COLORS.status.warning,
    warningBackground: PRIMITIVE_COLORS.status.warningBg,
    error: PRIMITIVE_COLORS.status.error,
    errorBackground: PRIMITIVE_COLORS.status.errorBg,
    info: PRIMITIVE_COLORS.status.info,
    infoBackground: PRIMITIVE_COLORS.status.infoBg,
  },
  interaction: {
    focusRing: PRIMITIVE_COLORS.burgundyScale[700],
    selectionBackground: PRIMITIVE_COLORS.burgundyScale[100],
    hoverBackground: PRIMITIVE_COLORS.neutralScale[50],
    activeBackground: PRIMITIVE_COLORS.neutralScale[100],
    disabledBackground: PRIMITIVE_COLORS.neutralScale[200],
    skeletonBackground: "#E9EDF1",
    skeletonHighlight: "#F5F7F9",
  },
  /** Future Broker, Owner & Super Admin Dashboard Tokens (Phases 21–46) */
  dashboard: {
    sidebarSurface: PRIMITIVE_COLORS.neutralScale[900],
    sidebarActiveSurface: PRIMITIVE_COLORS.burgundyScale[700],
    pageBackground: PRIMITIVE_COLORS.neutralScale[50],
    panelSurface: PRIMITIVE_COLORS.neutralWhite,
    tableHeaderSurface: PRIMITIVE_COLORS.neutralScale[100],
    tableRowHover: PRIMITIVE_COLORS.ivoryScale[50],
    tableBorder: PRIMITIVE_COLORS.neutralScale[200],
    chartPrimary: PRIMITIVE_COLORS.burgundyScale[700],
    chartSecondary: PRIMITIVE_COLORS.slateBlueScale[700],
    chartTertiary: PRIMITIVE_COLORS.neutralScale[700],
    chartPositive: PRIMITIVE_COLORS.status.success,
    chartNegative: PRIMITIVE_COLORS.status.error,
  },
} as const;

export const TYPOGRAPHY_TOKENS = {
  families: {
    display: 'var(--font-display), var(--font-sans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    sans: 'var(--font-sans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  scale: {
    displayXl: { desktop: "3.5rem", mobile: "2.125rem", lineHeight: "1.10", weight: "800", tracking: "-0.03em" },
    displayL: { desktop: "3rem", mobile: "1.875rem", lineHeight: "1.12", weight: "800", tracking: "-0.028em" },
    heading1: { desktop: "2.25rem", mobile: "1.625rem", lineHeight: "1.18", weight: "800", tracking: "-0.025em" },
    heading2: { desktop: "1.875rem", mobile: "1.375rem", lineHeight: "1.22", weight: "700", tracking: "-0.022em" },
    heading3: { desktop: "1.375rem", mobile: "1.1875rem", lineHeight: "1.30", weight: "700", tracking: "-0.018em" },
    heading4: { desktop: "1.125rem", mobile: "1rem", lineHeight: "1.35", weight: "700", tracking: "-0.012em" },
    bodyLarge: { desktop: "1rem", mobile: "0.9375rem", lineHeight: "1.60", weight: "400", tracking: "0" },
    bodyDefault: { desktop: "0.9375rem", mobile: "0.875rem", lineHeight: "1.55", weight: "400", tracking: "0" },
    bodySmall: { desktop: "0.8125rem", mobile: "0.8125rem", lineHeight: "1.48", weight: "400", tracking: "0" },
    caption: { desktop: "0.75rem", mobile: "0.75rem", lineHeight: "1.40", weight: "500", tracking: "0.01em" },
    buttonLabel: { desktop: "0.875rem", mobile: "0.875rem", lineHeight: "1.20", weight: "700", tracking: "0" },
    propertyPrice: { desktop: "1.5rem", mobile: "1.3125rem", lineHeight: "1.18", weight: "800", tracking: "-0.02em" },
    navLabel: { desktop: "0.875rem", mobile: "0.875rem", lineHeight: "1.20", weight: "600", tracking: "0" },
  },
} as const;

export const SPACING_SCALE = {
  0: "0px",
  "0.5": "2px",
  1: "4px",
  2: "8px",
  3: "12px",
  4: "16px",
  5: "20px",
  6: "24px",
  7: "28px",
  8: "32px",
  10: "40px",
  12: "48px",
  14: "56px",
  16: "64px",
  20: "80px",
  24: "96px",
  30: "120px",
} as const;

export const CONTAINER_WIDTHS = {
  standard: "80rem", // 1280px
  wide: "87.5rem", // 1400px (SRP & Split-Map)
  detail: "80rem", // 1280px (PDP)
  narrow: "42rem", // 672px (Auth, Forms, Reading)
  reading: "48rem", // 768px (Compatibility alias)
} as const;

export const RADIUS_SCALE = {
  none: "0px",
  xs: "4px",
  sm: "6px",
  md: "8px",
  control: "10px",
  lg: "12px",
  card: "14px",
  xl: "16px",
  "2xl": "20px",
  full: "9999px",
} as const;

export const ELEVATION_SCALE = {
  0: "none",
  1: "0 1px 2px rgba(30, 41, 54, 0.05), 0 2px 6px rgba(30, 41, 54, 0.04)",
  2: "0 10px 26px rgba(30, 41, 54, 0.10), 0 2px 6px rgba(30, 41, 54, 0.05)",
  3: "0 20px 48px rgba(30, 41, 54, 0.16), 0 6px 16px rgba(30, 41, 54, 0.08)",
} as const;

export const MOTION_TOKENS = {
  duration: {
    instant: "0ms",
    fast: "100ms",
    quick: "150ms",
    default: "200ms",
    moderate: "250ms",
    overlay: "300ms",
    supporting: "400ms",
  },
  easing: {
    standard: "cubic-bezier(0.22, 1, 0.36, 1)",
    exit: "cubic-bezier(0.4, 0, 1, 1)",
  },
} as const;

export const LAYER_Z_INDEX = {
  base: 0,
  raised: 10,
  sticky: 20,
  header: 40,
  dropdown: 45,
  popover: 50,
  backdrop: 60,
  dialog: 70,
  drawer: 75,
  toast: 100,
  critical: 120,
} as const;

export const CONTROL_SIZES = {
  compact: "36px",
  default: "44px",
  large: "48px",
  searchPrimary: "52px",
} as const;

export type DensityMode = "comfortable" | "efficient" | "operational";
