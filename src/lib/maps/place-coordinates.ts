/**
 * Public centre points for cities and localities, from Wikidata (CC0, items named in each row).
 * They describe a place, never a listing: every property in the same locality shares one point.
 * Coordinates stored on a City or Locality record take priority over this table.
 */
type Centre = readonly [lat: number, lng: number, wikidataId: string];

export const CITY_CENTRES: Readonly<Record<string, Centre>> = {
  "delhi": [28.6667, 77.2167, "Q1353"],
  "gurugram": [28.4667, 77.0333, "Q238508"],
  "noida": [28.57, 77.32, "Q278204"],
  "greater noida": [28.4962, 77.536, "Q2711899"],
  "ghaziabad": [28.6667, 77.4167, "Q207098"],
  "faridabad": [28.4167, 77.3, "Q200663"],
  "mumbai": [19.0758, 72.8775, "Q1156"],
  "pune": [18.5211, 73.8553, "Q1538"],
  "bengaluru": [12.9791, 77.5913, "Q1355"],
  "hyderabad": [17.3617, 78.4747, "Q1361"],
  "chennai": [13.0825, 80.275, "Q1352"],
  "ahmedabad": [23.0219, 72.5797, "Q1070"],
  "kolkata": [22.5675, 88.37, "Q1348"],
  "jaipur": [26.915, 75.82, "Q66485"],
  "chandigarh": [30.7333, 76.7797, "Q43433"],
  "lucknow": [26.847, 80.947, "Q47916"],
  "navi mumbai": [19.03, 73.01, "Q61445"],
  "thane": [19.18, 72.9633, "Q207749"],
  "indore": [22.7186, 75.855, "Q66616"],
  "kochi": [9.9667, 76.2833, "Q1800"],
  "surat": [21.205, 72.84, "Q4629"],
  "nagpur": [21.1497, 79.0806, "Q1513"],
  "bhopal": [23.2589, 77.4125, "Q80989"],
  "visakhapatnam": [17.6939, 83.2922, "Q200016"],
  "coimbatore": [11.0008, 76.9633, "Q9885"],
  "mohali": [30.7194, 76.7181, "Q1949069"],
  "dehradun": [30.318, 78.029, "Q199528"],
  "goa": [15.4019, 74.0433, "Q1171"],
};

/** Keyed `locality|city`. Places without a reliable entry are left out and fall back to the city. */
export const LOCALITY_CENTRES: Readonly<Record<string, Centre>> = {
  "dwarka|delhi": [28.6, 77.0542, "Q5317952"],
  "saket|delhi": [28.5192, 77.213, "Q7402907"],
  "vasant kunj|delhi": [28.5273, 77.1515, "Q3554888"],
  "indirapuram|ghaziabad": [28.6368, 77.3631, "Q6025086"],
  "powai|mumbai": [19.12, 72.91, "Q13118508"],
  "worli|mumbai": [19, 72.815, "Q1934607"],
  "baner|pune": [18.56, 73.7903, "Q4801087"],
  "whitefield|bengaluru": [12.97, 77.75, "Q5321082"],
  "indiranagar|bengaluru": [12.9699, 77.6499, "Q6025083"],
  "gachibowli|hyderabad": [17.4372, 78.3444, "Q1490776"],
  "kokapet|hyderabad": [17.3956, 78.3347, "Q6426560"],
  "anna nagar|chennai": [13.0846, 80.2179, "Q565956"],
  "bopal|ahmedabad": [23.032, 72.4678, "Q858154"],
};
