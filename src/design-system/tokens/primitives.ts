/**
 * Property25 — Primitive Color Tokens & Controlled Tonal Scales
 * Authoritative single source of truth for the permanently approved 5-color brand palette.
 *
 * Non-negotiable base brand hex values:
 * - Burgundy Prime: #6B0F29 (40% brand emphasis guidance)
 * - Slate Blue:     #2F4A64 (25% secondary/utility guidance)
 * - Soft Gray:      #D5D9DD (15% borders/dividers/subtle neutral guidance)
 * - Ivory Creme:    #F8F4EA (15% warm editorial/supporting surface guidance)
 * - Deep Slate:     #1E2936 (5% dark accent + 100% primary reading ink guidance)
 */

export const BRAND_PALETTE = {
  primary: { name: "Burgundy Prime", hex: "#6B0F29", proportion: "40%" },
  secondary: { name: "Slate Blue", hex: "#2F4A64", proportion: "25%" },
  neutral: { name: "Soft Gray", hex: "#D5D9DD", proportion: "15%" },
  background: { name: "Ivory Creme", hex: "#F8F4EA", proportion: "15%" },
  dark: { name: "Deep Slate", hex: "#1E2936", proportion: "5%" },
} as const;

export const PRIMITIVE_COLORS = {
  brand: {
    burgundy: "#6B0F29",
    slateBlue: "#2F4A64",
    softGray: "#D5D9DD",
    ivory: "#F8F4EA",
    deepSlate: "#1E2936",
  },
  neutralWhite: "#FFFFFF",

  /** Controlled Burgundy Prime scale (700 = exact #6B0F29) */
  burgundyScale: {
    50: "#FDF5F7",
    100: "#F7ECEF",
    200: "#ECD1D9",
    300: "#D9A4B4",
    400: "#BC6983",
    500: "#9B3455",
    600: "#811A3A",
    700: "#6B0F29", // Exact approved Burgundy Prime
    800: "#560C21",
    900: "#430A19",
    950: "#2B050F",
  },

  /** Controlled Slate Blue scale (700 = exact #2F4A64) */
  slateBlueScale: {
    50: "#F3F6F9",
    100: "#E8EEF3",
    200: "#CEDAE5",
    300: "#A7BDD0",
    400: "#7A99B5",
    500: "#547797",
    600: "#3E5E7C",
    700: "#2F4A64", // Exact approved Slate Blue
    800: "#243A4F",
    900: "#1C2E40",
    950: "#111D29",
  },

  /** Controlled Neutral scale anchored on Soft Gray (#D5D9DD = 200) & Deep Slate (#1E2936 = 900) */
  neutralScale: {
    0: "#FFFFFF",
    50: "#F8F9FA",
    100: "#F0F2F4",
    200: "#D5D9DD", // Exact approved Soft Gray
    300: "#B8C0C9",
    400: "#94A0AD",
    500: "#738190",
    600: "#546373",
    700: "#3E4D5D",
    800: "#2B3846",
    900: "#1E2936", // Exact approved Deep Slate
    950: "#121A23",
  },

  /** Warm Ivory scale anchored on Ivory Creme (#F8F4EA = 100) */
  ivoryScale: {
    50: "#FCFBF7",
    100: "#F8F4EA", // Exact approved Ivory Creme
    200: "#EFE8D6",
    300: "#E2D7BC",
  },

  /** Accessible Semantic Status Primitives (WCAG 2.2 AA checked on White & Ivory) */
  status: {
    success: "#18794E",
    successBg: "#E7F5EE",
    warning: "#935500",
    warningBg: "#FEF4E6",
    error: "#B42318",
    errorBg: "#FDECEB",
    info: "#2F4A64",
    infoBg: "#E8EEF3",
  },
} as const;

/**
 * Converts a 6-digit hex color to space-separated HSL channels (`H S% L%`)
 * required by Tailwind CSS 3.4 opacity modifiers (e.g., `bg-primary/10`).
 */
export function hexToHslChannels(hex: string): string {
  const red = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const green = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const chroma = max - min;
  const lightness = (max + min) / 2;

  if (chroma === 0) return `0 0% ${(lightness * 100).toFixed(4)}%`;

  let hue = (red - green) / chroma + 4;
  if (max === red) hue = (green - blue) / chroma;
  else if (max === green) hue = (blue - red) / chroma + 2;

  const degrees = (hue * 60 + 360) % 360;
  const saturation = chroma / (1 - Math.abs(2 * lightness - 1));

  return `${degrees.toFixed(4)} ${(saturation * 100).toFixed(4)}% ${(lightness * 100).toFixed(4)}%`;
}

/** Computes WCAG 2.x relative luminance for a 6-digit hex color. */
export function hexRelativeLuminance(hex: string): number {
  const channels = [hex.slice(1, 3), hex.slice(3, 5), hex.slice(5, 7)].map((part) => {
    const srgb = Number.parseInt(part, 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

/** Computes WCAG 2.x contrast ratio between two hex colors (1.0 to 21.0). */
export function hexContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = hexRelativeLuminance(foregroundHex);
  const l2 = hexRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
