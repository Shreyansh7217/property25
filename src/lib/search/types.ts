import type { ListingPurposeCodeValue } from "@/validations/taxonomy";
import type {
  AreaMetricValue,
  CoreFilterGroupKeyValue,
  FilterPresentationControlValue,
  QuickSelectRange,
} from "@/validations/search-config";

export interface FilterOptionItem {
  value: string;
  label: string;
}

export interface ResolvedSearchFilterItem {
  filterKey: string;
  fieldDefinitionId: string | null;
  groupKey: CoreFilterGroupKeyValue;
  displayLabel: string;
  helpText: string | null;
  controlType: FilterPresentationControlValue;
  displayOrder: number;
  isEnabled: boolean;
  isVisibleInBasic: boolean;
  isDefaultExpanded: boolean;
  unitType: string | null;
  options: FilterOptionItem[];
  quickSelectRanges: QuickSelectRange[];
  defaultValue: unknown;
  source: "CORE" | "DYNAMIC_FIELD" | "AMENITY";
  hasUnpublishedDraft?: boolean;
  configVersion: number;
}

export interface ResolvedSearchFilterSchema {
  scopeKey: string;
  purposeCode: ListingPurposeCodeValue;
  categorySlug: string;
  categoryName: string;
  propertyTypeSlug: string | null;
  propertyTypeName: string | null;
  supportsBhk: boolean;
  supportsFurnishing: boolean;
  supportsPossession: boolean;
  supportsAvailableFrom: boolean;
  supportsFloor: boolean;
  supportsAge: boolean;
  supportsPg: boolean;
  supportsPlot: boolean;
  supportsCommercial: boolean;
  defaultAreaMetric: AreaMetricValue;
  filters: ResolvedSearchFilterItem[];
  configVersion: number;
  dbStatus: "connected" | "unconfigured" | "unreachable";
}
