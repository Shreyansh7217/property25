export const BRAND_PALETTE = {
  primary: { name: "Burgundy Prime", hex: "#6B0F29" },
  secondary: { name: "Slate Blue", hex: "#2F4A64" },
  neutral: { name: "Soft Gray", hex: "#D5D9DD" },
  background: { name: "Ivory Creme", hex: "#F8F4EA" },
  dark: { name: "Deep Slate", hex: "#1E2936" },
} as const;

// Tailwind 3 needs channels to compose utilities such as bg-primary/10.
export function hexToHslChannels(hex: string) {
  const red = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const green = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const chroma = max - min;
  const lightness = (max + min) / 2;

  if (chroma === 0) return `0 0% ${lightness * 100}%`;

  let hue = (red - green) / chroma + 4;
  if (max === red) hue = (green - blue) / chroma;
  else if (max === green) hue = (blue - red) / chroma + 2;

  const degrees = (hue * 60 + 360) % 360;
  const saturation = chroma / (1 - Math.abs(2 * lightness - 1));

  return `${degrees.toFixed(6)} ${(saturation * 100).toFixed(6)}% ${(lightness * 100).toFixed(6)}%`;
}
