import type { MetadataRoute } from "next";
import { BRAND_ASSETS, BRAND_MONOGRAM, BRAND_NAME } from "@/lib/constants/brand";
import { BRAND_PALETTE } from "@/lib/constants/design-tokens";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_MONOGRAM,
    description:
      "Discover residential and commercial properties with property25. Explore property listings, compare options and connect with advertisers.",
    start_url: "/",
    display: "standalone",
    background_color: BRAND_PALETTE.background.hex,
    theme_color: BRAND_PALETTE.background.hex,
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: BRAND_ASSETS.icon192,
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: BRAND_ASSETS.icon512,
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
