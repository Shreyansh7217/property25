import mongoose, { Schema, type Model } from "mongoose";

export type MobilePlatform = "ios" | "android";
export type PushPermissionState = "GRANTED" | "DENIED" | "UNDETERMINED";

export interface MobileDeviceTokenDoc {
  tokenId: string;
  userId: string;
  deviceInstallationId: string;
  pushToken: string;
  platform: MobilePlatform;
  permissionState: PushPermissionState;
  appVersion: string;
  lastVerifiedAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const MobileDeviceTokenSchema = new Schema<MobileDeviceTokenDoc>(
  {
    tokenId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    deviceInstallationId: { type: String, required: true, trim: true },
    pushToken: { type: String, required: true, trim: true },
    platform: { type: String, enum: ["ios", "android"], required: true },
    permissionState: {
      type: String,
      enum: ["GRANTED", "DENIED", "UNDETERMINED"],
      required: true,
      default: "UNDETERMINED",
    },
    appVersion: { type: String, required: true, trim: true, default: "1.0.0" },
    lastVerifiedAt: { type: Date, required: true, default: () => new Date() },
    revokedAt: { type: Date, default: null },
  },
  {
    collection: "mobile_device_tokens",
    timestamps: true,
  }
);

MobileDeviceTokenSchema.index(
  { userId: 1, deviceInstallationId: 1 },
  { unique: true, name: "uniq_mobile_device_user_install" }
);
MobileDeviceTokenSchema.index(
  { pushToken: 1 },
  { unique: true, name: "uniq_mobile_device_push_token" }
);

export const MobileDeviceTokenModel: Model<MobileDeviceTokenDoc> =
  (mongoose.models.MobileDeviceToken as Model<MobileDeviceTokenDoc> | undefined) ??
  mongoose.model<MobileDeviceTokenDoc>("MobileDeviceToken", MobileDeviceTokenSchema);
