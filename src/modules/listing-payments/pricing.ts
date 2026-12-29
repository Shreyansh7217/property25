/** Listing prices in paise and visibility rules. Plain constants, so screens can show them without the validation code. */
export const LISTING_DAYS = 30;
export const BROKER_MINIMUM_PROPERTIES = 5;
export const LISTING_FEES = { BROKER: { initial: 2500, renewal: 4900 }, OWNER: { initial: 9900, renewal: 14900 } } as const;
