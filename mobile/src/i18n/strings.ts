export type MobileLocale = "en" | "hi";

export interface MobileStringBundle {
  brandTagline: string;
  searchPlaceholder: string;
  selectCity: string;
  allIndia: string;
  buy: string;
  rent: string;
  featuredProperties: string;
  verifiedProjects: string;
  financialTools: string;
  compare: string;
  mapExplore: string;
  searchThisArea: string;
  useMyLocation: string;
  enquireNow: string;
  offlineBanner: string;
  retry: string;
  noResultsTitle: string;
  noResultsBody: string;
  lockedNoticeTitle: string;
  lockedNoticeBody: string;
}

export const MOBILE_STRINGS: Record<MobileLocale, MobileStringBundle> = {
  en: {
    brandTagline: "Verified Indian Real Estate Marketplace",
    searchPlaceholder: "Search city, locality, project, or BHK...",
    selectCity: "Select City",
    allIndia: "All Cities",
    buy: "Buy",
    rent: "Rent",
    featuredProperties: "Published Properties",
    verifiedProjects: "Approved Projects",
    financialTools: "Financial Calculators",
    compare: "Compare Properties",
    mapExplore: "Explore Map",
    searchThisArea: "Search This Area",
    useMyLocation: "Use My Location",
    enquireNow: "Send Property Enquiry",
    offlineBanner: "You appear to be offline. Showing cached public listings where available.",
    retry: "Retry",
    noResultsTitle: "No published listings match",
    noResultsBody: "Try clearing one or more filters or switching to another city.",
    lockedNoticeTitle: "Customer Dashboards Locked",
    lockedNoticeBody:
      "Buyer, Tenant, Owner, Broker, and Builder accounts are currently locked during Public Launch Mode. Full public property discovery remains open without login.",
  },
  hi: {
    brandTagline: "सत्यापित भारतीय रियल एस्टेट मार्केटप्लेस",
    searchPlaceholder: "शहर, लोकैलिटी, प्रोजेक्ट या BHK खोजें...",
    selectCity: "शहर चुनें",
    allIndia: "सभी शहर",
    buy: "खरीदें",
    rent: "किराया",
    featuredProperties: "प्रकाशित प्रॉपर्टीज़",
    verifiedProjects: "स्वीकृत प्रोजेक्ट्स",
    financialTools: "वित्तीय कैलकुलेटर",
    compare: "प्रॉपर्टी तुलना",
    mapExplore: "मैप एक्सप्लोर करें",
    searchThisArea: "इस क्षेत्र में खोजें",
    useMyLocation: "मेरा स्थान उपयोग करें",
    enquireNow: "प्रॉपर्टी पूछताछ भेजें",
    offlineBanner: "इंटरनेट कनेक्शन उपलब्ध नहीं है। कृपया नेटवर्क जांचकर पुनः प्रयास करें।",
    retry: "पुनः प्रयास करें",
    noResultsTitle: "कोई प्रकाशित प्रॉपर्टी नहीं मिली",
    noResultsBody: "कृपया कुछ फ़िल्टर हटाएँ या दूसरा शहर चुनें।",
    lockedNoticeTitle: "ग्राहक डैशबोर्ड लॉक हैं",
    lockedNoticeBody:
      "पब्लिक लॉन्च मोड में ग्राहक डैशबोर्ड बंद हैं। आप बिना लॉगिन के सभी प्रकाशित प्रॉपर्टी और कैलकुलेटर देख सकते हैं।",
  },
};
