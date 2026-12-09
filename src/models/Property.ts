import { getMongooseModel } from "@/models/registry";

export const PropertyModel = getMongooseModel("Property");
export const PropertyMediaModel = getMongooseModel("PropertyMedia");
export const PropertyModerationHistoryModel = getMongooseModel(
  "PropertyModerationHistory"
);
export const PropertyStatusHistoryModel = getMongooseModel(
  "PropertyStatusHistory"
);
export const PropertyPostingSettingsModel = getMongooseModel(
  "PropertyPostingSettings"
);
export const PropertyAnalyticsDailyModel = getMongooseModel(
  "PropertyAnalyticsDaily"
);
export const PropertyViewDeduplicationModel = getMongooseModel(
  "PropertyViewDeduplication"
);
export const PropertyAmenityModel = getMongooseModel("PropertyAmenity");
export const ProjectModel = getMongooseModel("Project");
export const TowerModel = getMongooseModel("Tower");
export const UnitModel = getMongooseModel("Unit");
export const SavedPropertyModel = getMongooseModel("SavedProperty");
export const SavedSearchModel = getMongooseModel("SavedSearch");
export const SavedSearchAlertMatchModel = getMongooseModel(
  "SavedSearchAlertMatch"
);
