import mongoose from "mongoose";
import { approveExistingBrokerAccounts } from "../../src/modules/auth/broker-access";
async function main() {
  console.log(
    JSON.stringify(
      await approveExistingBrokerAccounts(process.argv.includes("--apply")),
      null,
      2,
    ),
  );
}
main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.name : "Broker approval migration failed",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
