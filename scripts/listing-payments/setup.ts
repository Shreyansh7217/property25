import {migrateListingPeriods} from "../../src/modules/listing-payments/migrate-periods";
/** Additive migration. No existing records or indexes are removed. */
import mongoose from "mongoose";
import {
  initializeListingPayments,
  getListingPricing,
} from "../../src/modules/listing-payments/service";
import {
  listingModels,
  ownerEntitlementModels,
} from "../../src/modules/listing-payments/models";
import {
  PhoneChallenge,
  UserProspect,
  UserInterest,
} from "../../src/modules/accounts/models";
async function main() {
  await initializeListingPayments();
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== "isdbgrid")
    throw new Error(
      "Listing transactions require a MongoDB replica set or sharded cluster. No user data was migrated.",
    );
  for (const model of [PhoneChallenge, UserProspect, UserInterest])
    await model.init();
  const pricing = await getListingPricing();
  const ownerPricing = await getListingPricing("OWNER");
  const periodMigration = await migrateListingPeriods(true);
  console.log(
    JSON.stringify(
      {
        database: mongoose.connection.name,
        collections: [
          ...listingModels,
          ...ownerEntitlementModels,
          PhoneChallenge,
          UserProspect,
          UserInterest,
        ].map((m) => m.collection.name),
        transactionsSupported: true,
        periodMigration,
        ownerPricing: {
          unitAmountPaise: ownerPricing.unitAmountPaise,
          maxProperties: ownerPricing.maxProperties,
          currency: ownerPricing.currency,
        },
        pricing: {
          unitAmountPaise: pricing.unitAmountPaise,
          maxProperties: pricing.maxProperties,
          currency: pricing.currency,
          taxBasisPoints: pricing.taxBasisPoints,
        },
      },
      null,
      2,
    ),
  );
}
main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "Listing setup failed",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
