import { getMongooseModel } from "@/models/registry";

export const CmsAssetModel = getMongooseModel("CmsAsset");
export const MediaFolderModel = getMongooseModel("MediaFolder");
export const MediaTagModel = getMongooseModel("MediaTag");
export const MediaAssetTagModel = getMongooseModel("MediaAssetTag");
export const MediaReferenceModel = getMongooseModel("MediaReference");
export const MediaPlatformSettingsModel = getMongooseModel(
  "MediaPlatformSettings"
);
