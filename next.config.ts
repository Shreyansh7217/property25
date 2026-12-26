import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    // Isolate `next dev` build artifacts from `next build` / `next start` so running a
    // production build never deletes or corrupts live CSS/JS chunks under `.next-dev`.
    distDir: process.env.NEXT_DIST_DIR ?? (phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next"),
    typescript: { tsconfigPath: phase === PHASE_DEVELOPMENT_SERVER ? "tsconfig.json" : "tsconfig.build.json" },
    // Protected media handlers read bundled images after checking the user's session.
    outputFileTracingIncludes: {
      "/api/protected-property-file": ["./public/images/**/*"],
      "/api/property-media/*": ["./public/images/**/*"],
      "/api/property-assets/*": ["./public/images/**/*"],
      "/api/media/file/*": ["./public/images/**/*"],
    },
    reactStrictMode: true,
    poweredByHeader: false,
    compress: true,
    experimental: {
      optimizePackageImports: [
        "lucide-react",
        "motion",
        "@radix-ui/react-alert-dialog",
        "@radix-ui/react-avatar",
        "@radix-ui/react-checkbox",
        "@radix-ui/react-dialog",
        "@radix-ui/react-dropdown-menu",
        "@radix-ui/react-label",
        "@radix-ui/react-popover",
        "@radix-ui/react-radio-group",
        "@radix-ui/react-select",
        "@radix-ui/react-separator",
        "@radix-ui/react-slider",
        "@radix-ui/react-slot",
        "@radix-ui/react-tabs",
        "@radix-ui/react-toast",
        "@radix-ui/react-tooltip",
      ],
    },
    async headers() {
      const isProdBuild = process.env.NODE_ENV === "production";
      const isProdTier =
        process.env.VERCEL_ENV === "production" ||
        process.env.NEXT_PUBLIC_APP_ENV === "production";
      const enforceCsp = process.env.CSP_ENFORCE === "true";
      const authDomain=process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim()??"";
      const authOrigin=/^[a-z0-9.-]+$/i.test(authDomain)?`https://${authDomain}`:"https://*.firebaseapp.com";

      const scriptSrc = isProdBuild
        ? "script-src 'self' https://checkout.razorpay.com https://apis.google.com https://www.gstatic.com 'unsafe-inline'"
        : "script-src 'self' https://checkout.razorpay.com https://apis.google.com https://www.gstatic.com 'unsafe-inline' 'unsafe-eval'";

      const cspDirectives = [
        "default-src 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        "object-src 'none'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com https://*.amazonaws.com https://*.cloudfront.net https://*.basemaps.cartocdn.com https://api.maptiler.com https://api.mapbox.com https://tile.openstreetmap.org",
        "media-src 'self' blob: https://res.cloudinary.com https://*.amazonaws.com https://*.cloudfront.net",
        "font-src 'self' data:",
        `frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://accounts.google.com ${authOrigin}`,
        `connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://api.cloudinary.com https://res.cloudinary.com https://*.basemaps.cartocdn.com https://api.maptiler.com https://api.mapbox.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://accounts.google.com ${authOrigin}`,
        "report-uri /api/security/csp-report",
      ].join("; ");

      const securityHeaders: Array<{ key: string; value: string }> = [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        { key: "X-DNS-Prefetch-Control", value: "on" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(self)",
        },
        {
          key: enforceCsp
            ? "Content-Security-Policy"
            : "Content-Security-Policy-Report-Only",
          value: cspDirectives,
        },
      ];

      if (isProdTier) {
        securityHeaders.push({
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        });
      }

      return [
        {
          source: "/(.*)",
          headers: securityHeaders,
        },
      ];
    },
    webpack(config, { dev, isServer }) {
      // See the loader for the React bug this corrects. It does nothing on a fixed React.
      if (!dev && !isServer) {
        config.module.rules.push({
          test: /react-dom-client\.production\.js$/,
          enforce: "pre",
          use: [path.join(process.cwd(), "scripts/webpack/react-hydration-replay-fix.cjs")],
        });
      }
      return config;
    },
    images: {
      // Resized images were discarded after 60 seconds, so the same photo was resized again and again.
      minimumCacheTTL: 14_400,
      formats: ["image/avif", "image/webp"],
      localPatterns: [
        { pathname: "/images/**" },
        { pathname: "/branding/**" },
        { pathname: "/api/media/file/**" },
        { pathname: "/api/property-assets/**" },
      ],
      remotePatterns: [
        {
          protocol: "https",
          hostname: "images.unsplash.com",
        },
        {
          protocol: "https",
          hostname: "res.cloudinary.com",
        },
        {
          protocol: "https",
          hostname: "**.amazonaws.com",
        },
        {
          protocol: "https",
          hostname: "**.cloudfront.net",
        },
      ],
    },
  };
}

