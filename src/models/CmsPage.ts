import { getMongooseModel } from "@/models/registry";

export const CmsPageModel = getMongooseModel("CmsPage");
export const CmsSectionModel = getMongooseModel("CmsSection");
export const CmsRevisionModel = getMongooseModel("CmsRevision");
export const CmsSiteSettingsModel = getMongooseModel("CmsSiteSettings");
export const CmsNavigationMenuModel = getMongooseModel("CmsNavigationMenu");
export const BrandingConfigurationModel = getMongooseModel(
  "BrandingConfiguration"
);
export const ContentCategoryModel = getMongooseModel("ContentCategory");
export const ContentTagModel = getMongooseModel("ContentTag");
export const EditorialArticleModel = getMongooseModel("EditorialArticle");
export const EditorialArticleTagModel = getMongooseModel("EditorialArticleTag");
export const EditorialRevisionModel = getMongooseModel("EditorialRevision");
export const FaqCategoryModel = getMongooseModel("FaqCategory");
export const FaqItemModel = getMongooseModel("FaqItem");
export const SupportTicketModel = getMongooseModel("SupportTicket");
export const SupportTicketReplyModel = getMongooseModel("SupportTicketReply");
export const CmsRedirectModel = getMongooseModel("CmsRedirect");
export const SeoGlobalConfigModel = getMongooseModel("SeoGlobalConfig");
export const SeoLocationMetadataModel = getMongooseModel("SeoLocationMetadata");
export const SeoConfigRevisionModel = getMongooseModel("SeoConfigRevision");
