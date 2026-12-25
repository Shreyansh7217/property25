import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import tailwindcssAnimate from "tailwindcss-animate";
import {
  BRAND_PALETTE,
  ELEVATION_SCALE,
  LAYER_Z_INDEX,
  PRIMITIVE_COLORS,
  hexToHslChannels,
} from "./src/design-system/tokens";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/design-system/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1.5rem",
        lg: "2rem",
      },
      screens: {
        "2xl": "1320px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        "border-strong": "hsl(var(--border-strong))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        overlay: "hsl(var(--overlay))",
        disabled: {
          DEFAULT: "hsl(var(--disabled))",
          foreground: "hsl(var(--disabled-foreground))",
        },
        background: "hsl(var(--background))",
        section: "hsl(var(--section-bg))",
        warm: "hsl(var(--surface-warm))",
        foreground: "hsl(var(--foreground))",
        supporting: "hsl(var(--supporting))",
        "ink-slate": "hsl(var(--ink-slate))",
        inverse: {
          DEFAULT: "hsl(var(--inverse))",
          foreground: "hsl(var(--inverse-foreground))",
        },
        surface: {
          DEFAULT: "hsl(var(--surface))",
          muted: "hsl(var(--surface-muted))",
          subtle: "hsl(var(--surface-muted))",
          warm: "hsl(var(--surface-warm))",
          elevated: "hsl(var(--surface-elevated))",
        },
        brand: {
          primary: "hsl(var(--accent))",
          "primary-hover": "hsl(var(--accent-hover))",
          deep: "hsl(var(--accent-hover))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          hover: "hsl(var(--primary-hover))",
          active: "hsl(var(--primary-active))",
          subtle: "hsl(var(--primary-subtle))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
          hover: "hsl(var(--secondary-hover))",
          active: "hsl(var(--secondary-active))",
          subtle: "hsl(var(--secondary-subtle))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          hover: "hsl(var(--accent-hover))",
          foreground: "hsl(var(--accent-foreground))",
          subtle: "hsl(var(--accent-subtle))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
        },
        burgundy: PRIMITIVE_COLORS.burgundyScale,
        "slate-blue": PRIMITIVE_COLORS.slateBlueScale,
        ivory: PRIMITIVE_COLORS.ivoryScale,
        "p25-neutral": PRIMITIVE_COLORS.neutralScale,
      },
      borderRadius: {
        "3xl": "var(--radius-3xl, 1.5rem)",
        "2xl": "var(--radius-2xl, 1rem)",
        xl: "var(--radius-xl, calc(var(--radius) + 4px))",
        lg: "var(--radius)",
        md: "var(--radius-md, calc(var(--radius) - 2px))",
        sm: "var(--radius-sm, calc(var(--radius) - 4px))",
      },
      boxShadow: {
        subtle: "var(--shadow-subtle, 0 1px 2px 0 rgba(16, 31, 52, 0.04))",
        card: "var(--shadow-card, 0 4px 14px -4px rgba(16, 31, 52, 0.07), 0 1px 3px -1px rgba(16, 31, 52, 0.04))",
        architectural:
          "var(--shadow-architectural, 0 1px 2px 0 rgba(16, 31, 52, 0.04), 0 10px 26px -12px rgba(16, 31, 52, 0.09))",
        elevated: "var(--shadow-elevated, 0 14px 32px -8px rgba(16, 31, 52, 0.11), 0 4px 12px -4px rgba(16, 31, 52, 0.05))",
        dropdown: "var(--shadow-dropdown, 0 18px 40px -10px rgba(16, 31, 52, 0.14), 0 6px 14px -6px rgba(16, 31, 52, 0.07))",
        floating: "var(--shadow-floating, 0 20px 48px -12px rgba(16, 31, 52, 0.22), 0 4px 14px -4px rgba(16, 31, 52, 0.08))",
        modal: "var(--shadow-modal, 0 24px 56px -12px rgba(16, 31, 52, 0.24), 0 8px 18px -6px rgba(16, 31, 52, 0.1))",
        "focus-brand": "var(--shadow-focus-brand, 0 0 0 3px rgba(107, 15, 41, 0.22))",
        "elevation-0": ELEVATION_SCALE[0],
        "elevation-1": ELEVATION_SCALE[1],
        "elevation-2": ELEVATION_SCALE[2],
        "elevation-3": ELEVATION_SCALE[3],
      },
      zIndex: {
        raised: String(LAYER_Z_INDEX.raised),
        sticky: String(LAYER_Z_INDEX.sticky),
        header: String(LAYER_Z_INDEX.header),
        dropdown: String(LAYER_Z_INDEX.dropdown),
        popover: String(LAYER_Z_INDEX.popover),
        backdrop: String(LAYER_Z_INDEX.backdrop),
        dialog: String(LAYER_Z_INDEX.dialog),
        drawer: String(LAYER_Z_INDEX.drawer),
        toast: String(LAYER_Z_INDEX.toast),
      },
      transitionTimingFunction: {
        architectural: "var(--motion-ease)",
      },
      transitionDuration: {
        fast: "var(--motion-fast)",
        base: "var(--motion-base)",
        slow: "var(--motion-slow)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        heading: ["var(--font-display)", "var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [
    tailwindcssAnimate,
    plugin(({ addBase }) => {
      const brandVariables = Object.entries(BRAND_PALETTE).flatMap(([role, { hex }]) => [
        [`--brand-${role}`, hex],
        [`--brand-${role}-hsl`, hexToHslChannels(hex)],
      ]);
      addBase({ ":root": Object.fromEntries(brandVariables) });
    }),
  ],
};

export default config;
