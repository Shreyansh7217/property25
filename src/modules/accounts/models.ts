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
    preferredCity: String,
    launchWaitlistConsent: Boolean,
    launchWaitlistConsentAt: Date,
    launchWaitlistConsentText: String,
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

const earlyAccessLeadNoteSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 2000 },
    createdAt: { type: Date, required: true, default: Date.now },
    createdByUserId: { type: String, required: true },
  },
  { _id: false },
);

const earlyAccessLeadSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, maxlength: 100 },
    phone: { type: String, required: true },
    countryCode: { type: String, required: true, default: "+91" },
    propertiesCount: { type: String, required: true },
    profession: { type: String, default: null },
    city: { type: String, default: null },
    offerPrice: { type: Number, required: true, default: 25 },
    consentStatus: { type: Boolean, required: true, default: false },
    consentAt: { type: Date, default: null },
    consentTextVersion: { type: String, default: null },
    consentText: { type: String, default: null },
    source: { type: String, required: true, default: "homepage_welcome_popup" },
    campaignId: { type: String, required: true },
    registeredCampaignIds: { type: [String], default: [] },
    landingPage: { type: String, required: true, default: "/" },
    utmSource: { type: String, default: null },
    utmMedium: { type: String, default: null },
    utmCampaign: { type: String, default: null },
    registeredAt: { type: Date, required: true },
    leadStatus: {
      type: String,
      enum: ["NEW", "CONTACTED", "INTERESTED", "CONVERTED"],
      default: "NEW",
    },
    followUpStatus: {
      type: String,
      enum: ["NOT_SCHEDULED", "SCHEDULED", "COMPLETED"],
      default: "NOT_SCHEDULED",
    },
    followUpAt: { type: Date, default: null },
    lastContactedAt: { type: Date, default: null },
    internalNotes: { type: [earlyAccessLeadNoteSchema], default: [] },
    submissionCount: { type: Number, default: 1 },
    updatedByUserId: { type: String, default: null },
  },
  { timestamps: true },
);
earlyAccessLeadSchema.index({ phone: 1 }, { unique: true, name: "early_access_leads_phone_unique" });
earlyAccessLeadSchema.index({ leadStatus: 1, registeredAt: -1 });
earlyAccessLeadSchema.index({ campaignId: 1, registeredAt: -1 });
export const EarlyAccessLead = model(
  "EarlyAccessLead",
  earlyAccessLeadSchema,
  "early_access_leads",
);

const earlyAccessEventSchema = new Schema(
  {
    _id: { type: String, required: true },
    event: {
      type: String,
      enum: [
        "welcome_popup_viewed",
        "welcome_popup_dismissed",
        "offer_cta_clicked",
        "registration_form_viewed",
        "registration_form_started",
        "registration_form_submitted",
        "registration_success",
        "registration_failed",
      ],
      required: true,
    },
    sessionHash: { type: String, required: true },
    campaignId: { type: String, required: true },
    landingPage: { type: String, required: true, default: "/" },
    utmSource: { type: String, default: null },
    utmMedium: { type: String, default: null },
    utmCampaign: { type: String, default: null },
    occurredAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);
earlyAccessEventSchema.index({ campaignId: 1, event: 1, occurredAt: -1 });
export const EarlyAccessEvent = model(
  "EarlyAccessEvent",
  earlyAccessEventSchema,
  "early_access_events",
);

const earlyAccessCampaignSettingsSchema = new Schema(
  {
    _id: { type: String, required: true, default: "active" },
    enabled: { type: Boolean, required: true, default: true },
    displayDelayMs: { type: Number, required: true, default: 5000 },
    repeatFrequencyDays: { type: Number, required: true, default: 0 },
    headline: { type: String, required: true, maxlength: 180 },
    offerPrice: { type: Number, required: true, default: 25 },
    ctaText: { type: String, required: true, maxlength: 48 },
    campaignId: { type: String, required: true, maxlength: 80 },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    updatedByUserId: { type: String, default: null },
  },
  { timestamps: true },
);
export const EarlyAccessCampaignSettings = model(
  "EarlyAccessCampaignSettings",
  earlyAccessCampaignSettingsSchema,
  "early_access_campaign_settings",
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
