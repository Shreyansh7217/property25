import { getMongooseModel } from "@/models/registry";

export const ListingPurposeModel = getMongooseModel("ListingPurpose");
export const PropertyCategoryDefinitionModel = getMongooseModel(
  "PropertyCategoryDefinition"
);
export const PropertyCategoryPurposeModel = getMongooseModel(
  "PropertyCategoryPurpose"
);
export const PropertyTypeDefinitionModel = getMongooseModel(
  "PropertyTypeDefinition"
);
export const PropertyTypeCategoryContextModel = getMongooseModel(
  "PropertyTypeCategoryContext"
);
export const PropertyTypePurposeModel = getMongooseModel("PropertyTypePurpose");
export const PropertyFieldDefinitionModel = getMongooseModel(
  "PropertyFieldDefinition"
);
export const PropertyFieldOptionModel = getMongooseModel("PropertyFieldOption");
export const PropertyTypeFieldModel = getMongooseModel("PropertyTypeField");
export const SearchFilterConfigurationModel = getMongooseModel(
  "SearchFilterConfiguration"
);
export const SearchConfigRevisionModel = getMongooseModel(
  "SearchConfigRevision"
);
export const SearchPresetModel = getMongooseModel("SearchPreset");
