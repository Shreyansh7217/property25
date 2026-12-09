import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { randomUUID } from "node:crypto";

const id = { type: String, default: randomUUID };
const money = {
  type: Number,
  required: true,
  min: 0,
  validate: Number.isSafeInteger,
};
const options = { timestamps: true, versionKey: false } as const;
const pricingSchema = new Schema(
  {
    _id: { type: String, default: "default" },
    unitAmountPaise: { ...money, default: 2500 },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    maxProperties: {
      type: Number,
      min: 1,
      max: 100,
      default: 100,
      required: true,
      validate: Number.isInteger,
    },
    taxBasisPoints: {
      type: Number,
      min: 0,
      max: 10000,
      default: 0,
      required: true,
      validate: Number.isInteger,
    },
    taxLabel: { type: String, default: "No additional tax configured" },
  },
  options,
);
const batchSchema = new Schema(
  {
    _id: id,
    brokerId: { type: String, required: true, index: true },
    propertyIds: { type: [String], default: [] },
  },
  options,
);
const orderSchema = new Schema(
  {
    _id: id,
    brokerId: { type: String, required: true },
    batchId: { type: String, required: true, unique: true },
    accountType: { type: String, enum: ["BROKER", "OWNER"], default: "BROKER" },
    purchaseKind: { type: String, enum: ["INITIAL", "RENEWAL"], default: "INITIAL" },
    listingDays: { type: Number, default: 30 },
    renewalKeys: { type: [String], default: undefined },
    ownerPurchaseKey: { type: String },
    razorpayOrderId: { type: String },
    keyId: { type: String, required: true },
    propertyIds: { type: [String], required: true },
    unitAmountPaise: money,
    subtotalPaise: money,
    taxPaise: money,
    totalPaise: money,
    taxLabel: { type: String, required: true },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    status: {
      type: String,
      enum: [
        "CREATING",
        "PENDING",
        "CAPTURED",
        "FAILED",
        "REFUNDED",
        "PARTIALLY_REFUNDED",
      ],
      default: "CREATING",
      required: true,
    },
    paymentId: String,
    capturedAt: Date,
    failureReason: String,
  },
  options,
);
orderSchema.index(
  { razorpayOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayOrderId: { $type: "string" } },
  },
);
orderSchema.index({ brokerId: 1, createdAt: -1 });
orderSchema.index({ renewalKeys: 1 }, { unique: true, partialFilterExpression: { renewalKeys: { $exists: true } } });
orderSchema.index(
  { ownerPurchaseKey: 1 },
  {
    unique: true,
    partialFilterExpression: { ownerPurchaseKey: { $type: "string" } },
  },
);
const itemSchema = new Schema(
  {
    _id: id,
    orderId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true, unique: true },
    brokerId: { type: String, required: true },
    feePaise: money,
    status: {
      type: String,
      enum: ["PENDING", "PAID", "SUBMITTED", "REFUNDED"],
      default: "PENDING",
      required: true,
    },
  },
  options,
);
const submissionSchema = new Schema(
  {
    _id: id,
    propertyId: { type: String, required: true, unique: true },
    paymentItemId: { type: String, required: true, unique: true },
    brokerId: { type: String, required: true },
    status: { type: String, default: "PENDING_MODERATION" },
    submittedAt: { type: Date, required: true },
  },
  options,
);
const attemptSchema = new Schema(
  {
    _id: id,
    orderId: { type: String, required: true, index: true },
    paymentId: { type: String, required: true, unique: true },
    status: { type: String, required: true },
    amountPaise: money,
    currency: { type: String, required: true },
    method: String,
    signatureVerified: { type: Boolean, default: false },
    capturedAt: Date,
  },
  options,
);
const eventSchema = new Schema(
  {
    _id: { type: String, required: true },
    eventType: { type: String, required: true },
    status: { type: String, enum: ["PROCESSED", "IGNORED"], required: true },
    processedAt: { type: Date, required: true },
  },
  options,
);
function model<S extends Schema>(
  name: string,
  schema: S,
  collection: string,
): mongoose.Model<InferSchemaType<S>> {
  return (
    (mongoose.models[name] as mongoose.Model<InferSchemaType<S>> | undefined) ??
    mongoose.model<InferSchemaType<S>>(name, schema, collection)
  );
}
export const ListingPricing = model(
  "ListingPricing",
  pricingSchema,
  "listing_pricing_config",
);
export const ListingBatch = model(
  "ListingBatch",
  batchSchema,
  "listing_batches",
);
export const ListingOrder = model(
  "ListingOrder",
  orderSchema,
  "listing_payment_orders",
);
export const ListingItem = model(
  "ListingItem",
  itemSchema,
  "listing_payment_items",
);
export const ListingSubmission = model(
  "ListingSubmission",
  submissionSchema,
  "listing_submissions",
);
export const ListingPayment = model(
  "ListingPayment",
  attemptSchema,
  "listing_payments",
);
export const ListingWebhookEvent = model(
  "ListingWebhookEvent",
  eventSchema,
  "listing_webhook_events",
);
const documentationSchema = new Schema(
  {
    _id: { type: String, required: true },
    brokerId: { type: String, required: true },
    ownershipType: {
      type: String,
      enum: [
        "FREEHOLD",
        "LEASEHOLD",
        "COOPERATIVE",
        "POWER_OF_ATTORNEY",
        "OTHER",
      ],
      default: "OTHER",
    },
    assetIds: { type: [String], default: [] },
    verificationDetails: { type: String, maxlength: 2000, default: "" },
  },
  options,
);
export const ListingDocumentation = model(
  "ListingDocumentation",
  documentationSchema,
  "listing_documentation",
);
const periodSchema = new Schema({
  _id: id, orderId: {type:String,required:true}, propertyId: {type:String,required:true,index:true},
  accountType: {type:String,enum:["BROKER","OWNER"],required:true},
  status: {type:String,enum:["READY","ACTIVE","REVOKED"],required:true},
  startsAt: {type:Date,default:null}, expiresAt: {type:Date,default:null}, previousExpiresAt: {type:Date,default:null}
}, options);
periodSchema.index({orderId:1,propertyId:1},{unique:true});
export const ListingPeriod = model("ListingPeriod",periodSchema,"listing_periods");

export const listingModels = [
  ListingPeriod,
  ListingDocumentation,
  ListingPricing,
  ListingBatch,
  ListingOrder,
  ListingItem,
  ListingSubmission,
  ListingPayment,
  ListingWebhookEvent,
];

const ownerEntitlementSchema = new Schema(
  {
    _id: { type: String, required: true },
    orderId: { type: String, required: true, unique: true },
    paymentId: { type: String, required: true, unique: true },
    amountPaise: { ...money, default: 9900 },
    status: {
      type: String,
      enum: ["AVAILABLE", "ALLOCATED", "REVOKED"],
      default: "AVAILABLE",
      required: true,
    },
    currentPropertyId: { type: String, default: null },
  },
  options,
);
ownerEntitlementSchema.index(
  { currentPropertyId: 1 },
  {
    unique: true,
    partialFilterExpression: { currentPropertyId: { $type: "string" } },
  },
);
export const OwnerEntitlement = model(
  "OwnerListingEntitlement",
  ownerEntitlementSchema,
  "owner_listing_entitlements",
);
export const OwnerEntitlementEvent = model(
  "OwnerEntitlementEvent",
  new Schema(
    {
      _id: { type: String, required: true },
      ownerId: { type: String, required: true, index: true },
      propertyId: String,
      action: { type: String, required: true },
      orderId: String,
    },
    options,
  ),
  "owner_entitlement_events",
);
export const ownerEntitlementModels = [OwnerEntitlement, OwnerEntitlementEvent];

