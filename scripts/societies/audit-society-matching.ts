import mongoose from "mongoose";
import { runDryRunSocietyMatchingReport } from "@/modules/societies/service";

async function main() {
  const report = await runDryRunSocietyMatchingReport();
  console.log("\n=== BE-06 MODULE A — DRY-RUN SOCIETY MATCHING & INTEGRITY REPORT ===");
  console.log(JSON.stringify(report, null, 2));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[BE-06 Societies Audit Error]", err);
  process.exit(1);
});
