import { getMongooseModel } from "@/models/registry";

export const UserModel = getMongooseModel("User");
export const RoleAssignmentModel = getMongooseModel("RoleAssignment");
export const UserProfileModel = getMongooseModel("UserProfile");
export const OwnerProfileModel = getMongooseModel("OwnerProfile");
export const BrokerProfileModel = getMongooseModel("BrokerProfile");
export const BuilderProfileModel = getMongooseModel("BuilderProfile");
export const BusinessVerificationModel = getMongooseModel("BusinessVerification");
export const AuthenticationSessionModel = getMongooseModel("AuthenticationSession");
export const AuthTokenModel = getMongooseModel("AuthToken");
export const AuthRateLimitBucketModel = getMongooseModel("AuthRateLimitBucket");
export const UserNotificationPreferenceModel = getMongooseModel(
  "UserNotificationPreference"
);
