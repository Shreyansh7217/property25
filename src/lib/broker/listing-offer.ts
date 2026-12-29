import {
  BROKER_MINIMUM_PROPERTIES,
  LISTING_DAYS,
  LISTING_FEES,
} from "@/modules/listing-payments/pricing";

function rupees(paise: number, decimals = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: paise % 100 === 0 ? decimals : 2,
  }).format(paise / 100);
}

const { initial, renewal } = LISTING_FEES.BROKER;

/** Display text for the broker listing offer, always derived from the prices the checkout charges. */
export const BROKER_OFFER = {
  days: LISTING_DAYS,
  minListings: BROKER_MINIMUM_PROPERTIES,
  newPrice: rupees(initial),
  newPriceExact: rupees(initial, 2),
  renewalPrice: rupees(renewal),
  renewalPriceExact: rupees(renewal, 2),
  minBatchPrice: rupees(initial * BROKER_MINIMUM_PROPERTIES),
  minBatchPriceExact: rupees(initial * BROKER_MINIMUM_PROPERTIES, 2),
} as const;
