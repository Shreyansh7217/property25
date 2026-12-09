import { prisma } from "@/lib/db/client";
import { withMongoTransaction, getMongoTransactionSession } from "@/lib/db/mongoose-adapter";
import { ListingOrder, ListingPeriod, ListingPricing } from "./models";
import { listingPeriodEnd } from "./rules";
/** Add deadlines to legacy captured listings without rewriting historical invoices or taking payment. */
export async function migrateListingPeriods(apply = false) {
  const orders = await ListingOrder.find({status:"CAPTURED"}).sort({capturedAt:1,createdAt:1}).lean();
  let planned=0, migrated=0;
  for(const order of orders) for(const propertyId of order.propertyIds){
    if(await ListingPeriod.exists({propertyId})) continue;
    const property=await prisma.property.findUnique({where:{id:propertyId}});
    if(!property)continue;
    planned++;
    if(!apply)continue;
    await withMongoTransaction(async()=>{
      if(await ListingPeriod.exists({propertyId}).session(getMongoTransactionSession() ?? null))return;
      const startsAt=property.publishedAt ?? (["ACTIVE","UNDER_OFFER","PAUSED"].includes(property.status)?new Date():null);
      const deadline=startsAt?listingPeriodEnd(startsAt):null;
      const expiresAt=deadline&&property.expiresAt?new Date(Math.min(deadline.getTime(),property.expiresAt.getTime())):deadline;
      await ListingPeriod.create([{propertyId,orderId:order._id,accountType:order.accountType??"BROKER",status:startsAt?"ACTIVE":"READY",startsAt,expiresAt}],{session:getMongoTransactionSession()});
      if(expiresAt)await prisma.property.update({where:{id:propertyId},data:{expiresAt}});
      migrated++;
    });
  }
  if(apply){
    await ListingPricing.updateOne({_id:"default"},{$set:{unitAmountPaise:2500,maxProperties:100}});
    await ListingPricing.updateOne({_id:"owner"},{$set:{unitAmountPaise:9900,maxProperties:1}});
  }
  return {apply,planned,migrated};
}
