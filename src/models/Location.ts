import { getMongooseModel } from "@/models/registry";

export const CountryModel = getMongooseModel("Country");
export const StateModel = getMongooseModel("State");
export const DistrictModel = getMongooseModel("District");
export const CityModel = getMongooseModel("City");
export const LocalityModel = getMongooseModel("Locality");
export const SubLocalityModel = getMongooseModel("SubLocality");
export const SearchRegionModel = getMongooseModel("SearchRegion");
export const SearchRegionCityModel = getMongooseModel("SearchRegionCity");
export const LocationAliasModel = getMongooseModel("LocationAlias");
export const LocationModel = getMongooseModel("Location");
export const LocationImportRunModel = getMongooseModel("LocationImportRun");
