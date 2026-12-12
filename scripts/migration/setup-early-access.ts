import mongoose from "mongoose";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  EarlyAccessCampaignSettings,
  EarlyAccessEvent,
  EarlyAccessLead,
} from "@/modules/accounts/models";

async function ensureCollectionAndIndexes(model: typeof EarlyAccessLead | typeof EarlyAccessEvent | typeof EarlyAccessCampaignSettings) {
  try {
    await model.createCollection();
  } catch (error) {
    const namespaceExists = typeof error === "object" && error !== null && "code" in error && error.code === 48;
    if (!namespaceExists) throw error;
  }
  await model.createIndexes();
  console.log(`Ready: ${model.collection.name}`);
}

async function main() {
  await connectToMongoDB();
  await ensureCollectionAndIndexes(EarlyAccessLead);
  await ensureCollectionAndIndexes(EarlyAccessEvent);
  await ensureCollectionAndIndexes(EarlyAccessCampaignSettings);
}

main()
  .then(() => mongoose.disconnect())
  .catch(async (error: unknown) => {
    console.error("Early access collection setup failed:", error instanceof Error ? error.name : "UnknownError");
    await mongoose.disconnect().catch(() => undefined);
    process.exitCode = 1;
  });
