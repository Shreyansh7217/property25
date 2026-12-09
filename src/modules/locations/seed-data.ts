import type { StateTypeValue, SubLocalityTypeValue } from "@/validations/locations";

export interface SeedState {
  code: string;
  name: string;
  slug: string;
  type: StateTypeValue;
  displayOrder: number;
}

export interface SeedCity {
  name: string;
  slug: string;
  stateCode: string;
  administrativeDistrict?: string;
  isPopular: boolean;
  displayOrder: number;
  aliases: readonly string[];
  corridorSummary: string;
}

export interface SeedLocality {
  citySlug: string;
  name: string;
  slug: string;
  district?: string;
  isPopular: boolean;
  displayOrder: number;
  aliases?: readonly string[];
  subLocalities?: ReadonlyArray<{
    name: string;
    slug: string;
    type: SubLocalityTypeValue;
    displayOrder: number;
  }>;
}

export const SEED_INDIA_COUNTRY = {
  code: "IN",
  name: "India",
  slug: "india",
  phoneCode: "+91",
  currencyCode: "INR",
  displayOrder: 1,
} as const;

export const SEED_INDIAN_STATES: readonly SeedState[] = [
  { code: "DL", name: "Delhi", slug: "delhi", type: "UNION_TERRITORY", displayOrder: 1 },
  { code: "HR", name: "Haryana", slug: "haryana", type: "STATE", displayOrder: 2 },
  { code: "UP", name: "Uttar Pradesh", slug: "uttar-pradesh", type: "STATE", displayOrder: 3 },
  { code: "MH", name: "Maharashtra", slug: "maharashtra", type: "STATE", displayOrder: 4 },
  { code: "KA", name: "Karnataka", slug: "karnataka", type: "STATE", displayOrder: 5 },
  { code: "TG", name: "Telangana", slug: "telangana", type: "STATE", displayOrder: 6 },
  { code: "TN", name: "Tamil Nadu", slug: "tamil-nadu", type: "STATE", displayOrder: 7 },
  { code: "GJ", name: "Gujarat", slug: "gujarat", type: "STATE", displayOrder: 8 },
];

export const SEED_INDIAN_CITIES: readonly SeedCity[] = [
  {
    name: "Delhi",
    slug: "delhi",
    stateCode: "DL",
    isPopular: true,
    displayOrder: 1,
    aliases: ["New Delhi"],
    corridorSummary: "Dwarka, Saket, Vasant Kunj, Rohini & South Delhi",
  },
  {
    name: "Gurugram",
    slug: "gurugram",
    stateCode: "HR",
    administrativeDistrict: "Gurugram",
    isPopular: true,
    displayOrder: 2,
    aliases: ["Gurgaon"],
    corridorSummary: "Golf Course Road, DLF Cyber City, Sohna Road & Dwarka Expressway",
  },
  {
    name: "Noida",
    slug: "noida",
    stateCode: "UP",
    administrativeDistrict: "Gautam Buddha Nagar",
    isPopular: true,
    displayOrder: 3,
    aliases: [],
    corridorSummary: "Sector 150, Noida Expressway, Sector 62 & Central Noida",
  },
  {
    name: "Greater Noida",
    slug: "greater-noida",
    stateCode: "UP",
    administrativeDistrict: "Gautam Buddha Nagar",
    isPopular: false,
    displayOrder: 4,
    aliases: ["Gr Noida"],
    corridorSummary: "Pari Chowk, Greater Noida West & Yamuna Expressway Belt",
  },
  {
    name: "Ghaziabad",
    slug: "ghaziabad",
    stateCode: "UP",
    administrativeDistrict: "Ghaziabad",
    isPopular: false,
    displayOrder: 5,
    aliases: [],
    corridorSummary: "Indirapuram, Vaishali & Raj Nagar Extension",
  },
  {
    name: "Faridabad",
    slug: "faridabad",
    stateCode: "HR",
    administrativeDistrict: "Faridabad",
    isPopular: false,
    displayOrder: 6,
    aliases: [],
    corridorSummary: "Sector 21C, Surajkund Road & Greater Faridabad",
  },
  {
    name: "Mumbai",
    slug: "mumbai",
    stateCode: "MH",
    isPopular: true,
    displayOrder: 7,
    aliases: ["Bombay"],
    corridorSummary: "Powai, Worli, Bandra West, Andheri West & Lower Parel",
  },
  {
    name: "Pune",
    slug: "pune",
    stateCode: "MH",
    administrativeDistrict: "Pune",
    isPopular: true,
    displayOrder: 8,
    aliases: [],
    corridorSummary: "Baner, Hinjewadi, Kharadi, Wakad & Kalyani Nagar",
  },
  {
    name: "Bengaluru",
    slug: "bengaluru",
    stateCode: "KA",
    administrativeDistrict: "Bengaluru Urban",
    isPopular: true,
    displayOrder: 9,
    aliases: ["Bangalore"],
    corridorSummary: "Whitefield, Indiranagar, Sarjapur Road & Koramangala",
  },
  {
    name: "Hyderabad",
    slug: "hyderabad",
    stateCode: "TG",
    isPopular: true,
    displayOrder: 10,
    aliases: [],
    corridorSummary: "Gachibowli, Kokapet, Madhapur & Financial District",
  },
  {
    name: "Chennai",
    slug: "chennai",
    stateCode: "TN",
    administrativeDistrict: "Chennai",
    isPopular: true,
    displayOrder: 11,
    aliases: ["Madras"],
    corridorSummary: "OMR IT Corridor, Anna Nagar, Adyar & ECR",
  },
  {
    name: "Ahmedabad",
    slug: "ahmedabad",
    stateCode: "GJ",
    administrativeDistrict: "Ahmedabad",
    isPopular: true,
    displayOrder: 12,
    aliases: [],
    corridorSummary: "SG Highway, Bopal, Prahlad Nagar & Science City Belt",
  },
];

export const SEED_SEARCH_REGIONS = [
  {
    code: "DELHI_NCR",
    name: "Delhi NCR",
    slug: "delhi-ncr",
    description:
      "National Capital Region spanning Delhi, Gurugram, Noida, Greater Noida, Ghaziabad, and Faridabad across Delhi, Haryana, and Uttar Pradesh.",
    isPopular: true,
    displayOrder: 1,
    citySlugs: [
      "delhi",
      "gurugram",
      "noida",
      "greater-noida",
      "ghaziabad",
      "faridabad",
    ],
    aliases: ["NCR", "Delhi-NCR", "National Capital Region"],
  },
] as const;

export const SEED_INDIAN_LOCALITIES: readonly SeedLocality[] = [
  // Delhi
  {
    citySlug: "delhi",
    name: "Dwarka",
    slug: "dwarka-delhi",
    district: "South West Delhi",
    isPopular: true,
    displayOrder: 1,
    subLocalities: [
      { name: "Sector 10", slug: "sector-10-dwarka-delhi", type: "SECTOR", displayOrder: 1 },
      { name: "Sector 12", slug: "sector-12-dwarka-delhi", type: "SECTOR", displayOrder: 2 },
    ],
  },
  {
    citySlug: "delhi",
    name: "Saket",
    slug: "saket-delhi",
    district: "South Delhi",
    isPopular: true,
    displayOrder: 2,
  },
  {
    citySlug: "delhi",
    name: "Vasant Kunj",
    slug: "vasant-kunj-delhi",
    district: "New Delhi",
    isPopular: true,
    displayOrder: 3,
  },
  // Gurugram
  {
    citySlug: "gurugram",
    name: "Golf Course Road",
    slug: "golf-course-road-gurugram",
    isPopular: true,
    displayOrder: 1,
    subLocalities: [
      { name: "Sector 54", slug: "sector-54-golf-course-road-gurugram", type: "SECTOR", displayOrder: 1 },
    ],
  },
  {
    citySlug: "gurugram",
    name: "DLF Cyber City",
    slug: "dlf-cyber-city-gurugram",
    isPopular: true,
    displayOrder: 2,
    aliases: ["Cyber City", "Cybercity"],
    subLocalities: [
      { name: "Phase 2", slug: "phase-2-dlf-cyber-city-gurugram", type: "PHASE", displayOrder: 1 },
    ],
  },
  {
    citySlug: "gurugram",
    name: "Dwarka Expressway",
    slug: "dwarka-expressway-gurugram",
    isPopular: true,
    displayOrder: 3,
  },
  // Noida
  {
    citySlug: "noida",
    name: "Sector 150",
    slug: "sector-150-noida",
    isPopular: true,
    displayOrder: 1,
    subLocalities: [
      { name: "Noida Expressway", slug: "noida-expressway-sector-150", type: "CORRIDOR", displayOrder: 1 },
    ],
  },
  {
    citySlug: "noida",
    name: "Sector 62",
    slug: "sector-62-noida",
    isPopular: true,
    displayOrder: 2,
  },
  // Greater Noida
  {
    citySlug: "greater-noida",
    name: "Pari Chowk",
    slug: "pari-chowk-greater-noida",
    isPopular: true,
    displayOrder: 1,
  },
  {
    citySlug: "greater-noida",
    name: "Greater Noida West",
    slug: "greater-noida-west",
    isPopular: true,
    displayOrder: 2,
    aliases: ["Noida Extension", "Noida Ext"],
  },
  // Ghaziabad
  {
    citySlug: "ghaziabad",
    name: "Indirapuram",
    slug: "indirapuram-ghaziabad",
    isPopular: true,
    displayOrder: 1,
  },
  {
    citySlug: "ghaziabad",
    name: "Vaishali",
    slug: "vaishali-ghaziabad",
    isPopular: false,
    displayOrder: 2,
  },
  // Faridabad
  {
    citySlug: "faridabad",
    name: "Sector 21C",
    slug: "sector-21c-faridabad",
    isPopular: true,
    displayOrder: 1,
  },
  // Mumbai
  {
    citySlug: "mumbai",
    name: "Powai",
    slug: "powai-mumbai",
    district: "Mumbai Suburban",
    isPopular: true,
    displayOrder: 1,
  },
  {
    citySlug: "mumbai",
    name: "Worli",
    slug: "worli-mumbai",
    district: "Mumbai City",
    isPopular: true,
    displayOrder: 2,
  },
  {
    citySlug: "mumbai",
    name: "Bandra West",
    slug: "bandra-west-mumbai",
    district: "Mumbai Suburban",
    isPopular: true,
    displayOrder: 3,
  },
  // Pune
  {
    citySlug: "pune",
    name: "Baner",
    slug: "baner-pune",
    isPopular: true,
    displayOrder: 1,
  },
  {
    citySlug: "pune",
    name: "Hinjewadi",
    slug: "hinjewadi-pune",
    isPopular: true,
    displayOrder: 2,
  },
  // Bengaluru
  {
    citySlug: "bengaluru",
    name: "Whitefield",
    slug: "whitefield-bengaluru",
    isPopular: true,
    displayOrder: 1,
    aliases: ["White Field"],
    subLocalities: [
      { name: "ITPL Main Road", slug: "itpl-main-road-whitefield-bengaluru", type: "CORRIDOR", displayOrder: 1 },
    ],
  },
  {
    citySlug: "bengaluru",
    name: "Indiranagar",
    slug: "indiranagar-bengaluru",
    isPopular: true,
    displayOrder: 2,
    subLocalities: [
      { name: "100 Feet Road", slug: "100-feet-road-indiranagar-bengaluru", type: "CORRIDOR", displayOrder: 1 },
    ],
  },
  {
    citySlug: "bengaluru",
    name: "Sarjapur Road",
    slug: "sarjapur-road-bengaluru",
    isPopular: true,
    displayOrder: 3,
  },
  // Hyderabad
  {
    citySlug: "hyderabad",
    name: "Gachibowli",
    slug: "gachibowli-hyderabad",
    isPopular: true,
    displayOrder: 1,
    subLocalities: [
      { name: "Financial District", slug: "financial-district-gachibowli-hyderabad", type: "CORRIDOR", displayOrder: 1 },
    ],
  },
  {
    citySlug: "hyderabad",
    name: "Kokapet",
    slug: "kokapet-hyderabad",
    isPopular: true,
    displayOrder: 2,
  },
  // Chennai
  {
    citySlug: "chennai",
    name: "OMR",
    slug: "omr-chennai",
    isPopular: true,
    displayOrder: 1,
    aliases: ["Old Mahabalipuram Road"],
    subLocalities: [
      { name: "Sholinganallur", slug: "sholinganallur-omr-chennai", type: "NEIGHBORHOOD", displayOrder: 1 },
    ],
  },
  {
    citySlug: "chennai",
    name: "Anna Nagar",
    slug: "anna-nagar-chennai",
    isPopular: true,
    displayOrder: 2,
  },
  // Ahmedabad
  {
    citySlug: "ahmedabad",
    name: "SG Highway",
    slug: "sg-highway-ahmedabad",
    isPopular: true,
    displayOrder: 1,
    aliases: ["Sarkhej Gandhinagar Highway"],
  },
  {
    citySlug: "ahmedabad",
    name: "Bopal",
    slug: "bopal-ahmedabad",
    isPopular: true,
    displayOrder: 2,
  },
];
