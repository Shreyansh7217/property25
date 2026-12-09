import { getMongooseModel } from "@/models/registry";

export const EnquiryModel = getMongooseModel("Enquiry");
export const SiteVisitModel = getMongooseModel("SiteVisit");
export const LeadModel = getMongooseModel("Lead");
export const LeadActivityModel = getMongooseModel("LeadActivity");
export const LeadNoteModel = getMongooseModel("LeadNote");
export const LeadFollowUpModel = getMongooseModel("LeadFollowUp");
export const ContactConsentRecordModel = getMongooseModel(
  "ContactConsentRecord"
);
export const ContactRevealLogModel = getMongooseModel("ContactRevealLog");
export const CrmPlatformSettingsModel = getMongooseModel("CrmPlatformSettings");
export const OrganizationModel = getMongooseModel("Organization");
export const OrganizationMembershipModel = getMongooseModel(
  "OrganizationMembership"
);
export const OrganizationInvitationModel = getMongooseModel(
  "OrganizationInvitation"
);
export const PropertyAssignmentModel = getMongooseModel("PropertyAssignment");
export const EnquiryAssignmentModel = getMongooseModel("EnquiryAssignment");
