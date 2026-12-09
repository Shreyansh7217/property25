import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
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
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        section: "hsl(var(--section-bg))",
        warm: "hsl(var(--surface-warm))",
        foreground: "hsl(var(--foreground))",
        "ink-slate": "hsl(var(--ink-slate))",
        navy: {
          DEFAULT: "#110D10",
          deep: "#0A0709",
        },
        surface: {
          DEFAULT: "hsl(var(--surface))",
          muted: "hsl(var(--surface-muted))",
          subtle: "hsl(var(--surface-muted))",
          warm: "hsl(var(--surface-warm))",
          elevated: "hsl(var(--surface-elevated))",
        },
        brand: {
          navy: "#110D10",
          "navy-deep": "#0A0709",
          noir: "#110D10",
          merlot: "#6B1D2F",
          gold: "#D4AF37",
          cream: "#FAF6F0",
          primary: "hsl(var(--accent))",
          "primary-hover": "hsl(var(--accent-hover))",
          deep: "hsl(var(--accent-hover))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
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
      },
      borderRadius: {
        xl: "calc(var(--radius) + 4px)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(16, 31, 52, 0.04)",
        card: "0 4px 14px -4px rgba(16, 31, 52, 0.07), 0 1px 3px -1px rgba(16, 31, 52, 0.04)",
        architectural:
          "0 1px 2px 0 rgba(16, 31, 52, 0.04), 0 10px 26px -12px rgba(16, 31, 52, 0.09)",
        elevated: "0 14px 32px -8px rgba(16, 31, 52, 0.11), 0 4px 12px -4px rgba(16, 31, 52, 0.05)",
        dropdown: "0 18px 40px -10px rgba(16, 31, 52, 0.14), 0 6px 14px -6px rgba(16, 31, 52, 0.07)",
        floating: "0 20px 48px -12px rgba(16, 31, 52, 0.22), 0 4px 14px -4px rgba(16, 31, 52, 0.08)",
        modal: "0 24px 56px -12px rgba(16, 31, 52, 0.24), 0 8px 18px -6px rgba(16, 31, 52, 0.1)",
        "focus-brand": "0 0 0 3px rgba(107, 29, 47, 0.22)",
      },
      transitionTimingFunction: {
        architectural: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        fast: "140ms",
        base: "200ms",
        slow: "320ms",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "Georgia", "serif"],
        heading: ["var(--font-display)", "var(--font-sans)", "Georgia", "serif"],
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
