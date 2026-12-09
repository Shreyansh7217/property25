import type { Metadata } from "next";
import { AreaConverterClient } from "@/components/calculators/area-and-yield-clients";
import {
  parseCalculatorPrefillParams,
  type RawSearchParams,
} from "@/lib/calculators/prefill-params";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Indian Land Area Converter & Price per Sq.Ft. Calculator | property25",
  description:
    "Convert accurately between Sq.Ft., Sq.M., Gaj, Acres, Hectares, Guntha, Ground, Cent, Marla, Kanal, Katha, Biswa, and state-specific Bigha units, plus compute comparable price per unit.",
  alternates: { canonical: "/resources/area-converter" },
};

export default async function AreaConverterPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const prefill = parseCalculatorPrefillParams(sp);
  return <AreaConverterClient initialPrefill={prefill} />;
}
