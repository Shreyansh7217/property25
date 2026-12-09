import mongoose from "mongoose";
import {initializeListingPayments} from "../../src/modules/listing-payments/service";
import {migrateListingPeriods} from "../../src/modules/listing-payments/migrate-periods";
async function main(){await initializeListingPayments();console.log(JSON.stringify(await migrateListingPeriods(process.argv.includes("--apply")),null,2));}
main().catch(error=>{console.error(error instanceof Error?error.message:"Period migration failed");process.exitCode=1}).finally(()=>mongoose.disconnect());
