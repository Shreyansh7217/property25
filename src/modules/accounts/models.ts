import mongoose, { Schema, type InferSchemaType } from "mongoose";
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
const challengeSchema = new Schema(
  {
    _id: { type: String, required: true },
    phone: { type: String, required: true },
    providerSid: { type: String, required: true },
    provider: { type: String, enum: ["TWILIO", "BREVO"], default: "TWILIO" },
    status: { type: String, enum: ["SENDING", "READY", "FAILED"], default: "READY" },
    otpHash: String,
    providerMessageId: String,
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    consumedAt: Date,
  },
  { timestamps: true },
);
challengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const PhoneChallenge = model(
  "AccountPhoneChallenge",
  challengeSchema,
  "account_phone_challenges",
);
const prospectSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: String,
    email: String,
    phone: String,
    accountType: String,
    provider: String,
    registrationDate: Date,
    lastLogin: Date,
    firstPropertyId: String,
    lastPropertyId: String,
    viewedPropertyIds: { type: [String], default: [] },
    lastSearch: Schema.Types.Mixed,
    status: {
      type: String,
      enum: ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "INACTIVE"],
      default: "NEW",
    },
    notes: { type: [String], default: [] },
    assignedToUserId: String,
    enquirySubmitted: { type: Boolean, default: false },
  },
  { timestamps: true },
);
prospectSchema.index({ email: 1 });
prospectSchema.index({ phone: 1 });
prospectSchema.index({ updatedAt: -1 });
export const UserProspect = model(
  "UserProspect",
  prospectSchema,
  "user_prospects",
);
export const UserInterest = model(
  "UserInterest",
  new Schema(
    {
      _id: { type: String, required: true },
      userId: { type: String, required: true, index: true },
      propertyId: String,
      event: { type: String, required: true },
      details: Schema.Types.Mixed,
    },
    { timestamps: true },
  ),
  "user_interest_events",
);
