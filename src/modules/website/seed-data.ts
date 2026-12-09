import type { CmsPageInput } from "@/validations/cms";
import type { EditorialBlockInput, EditorialContentTypeValue } from "@/validations/website-content";

export interface SeedCategoryDef {
  contentType: EditorialContentTypeValue;
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
}

export interface SeedArticleDef {
  contentType: EditorialContentTypeValue;
  slug: string;
  title: string;
  excerpt: string;
  summary: string;
  categorySlug: string;
  tagSlugs: string[];
  coverImageUrl: string;
  coverImageAlt: string;
  readingTimeMinutes: number;
  authorName: string;
  authorRole: string;
  isFeatured: boolean;
  isDemoContent: boolean;
  publishedAt: string;
  structuredBlocks: EditorialBlockInput[];
}

export interface SeedFaqCategoryDef {
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
}

export interface SeedFaqItemDef {
  categorySlug: string;
  question: string;
  answer: string;
  displayOrder: number;
  isFeatured: boolean;
  pageScopes: string[];
}

export const SEED_CONTENT_CATEGORIES: readonly SeedCategoryDef[] = [
  // BLOG Categories
  {
    contentType: "BLOG",
    name: "Home Buying",
    slug: "home-buying",
    description: "Practical due-diligence frameworks, RERA checks, and shortlisting strategies for Indian home buyers.",
    icon: "Home",
    displayOrder: 1,
  },
  {
    contentType: "BLOG",
    name: "Renting & Co-Living",
    slug: "renting-coliving",
    description: "Guidance for residential tenants, landlords, security deposits, and managed PG accommodations.",
    icon: "KeyRound",
    displayOrder: 2,
  },
  {
    contentType: "BLOG",
    name: "Home Loans & Finance",
    slug: "home-loans-finance",
    description: "Understanding EMI amortization, FOIR affordability ratios, and down-payment planning.",
    icon: "Calculator",
    displayOrder: 3,
  },
  {
    contentType: "BLOG",
    name: "Property Documentation",
    slug: "property-documentation",
    description: "Carpet area definitions, RERA disclosures, and physical site visit verification checklists.",
    icon: "FileCheck2",
    displayOrder: 4,
  },
  {
    contentType: "BLOG",
    name: "Commercial Real Estate",
    slug: "commercial-real-estate",
    description: "Evaluating Grade-A offices, high-street retail units, coworking spaces, and logistics warehouses.",
    icon: "Building2",
    displayOrder: 5,
  },
  {
    contentType: "BLOG",
    name: "Property Investment",
    slug: "property-investment",
    description: "Gross vs net rental yield analysis and residential plot vs apartment comparison frameworks.",
    icon: "TrendingUp",
    displayOrder: 6,
  },
  // GUIDE Categories
  {
    contentType: "GUIDE",
    name: "Buyer & Tenant Playbooks",
    slug: "buyer-tenant-playbooks",
    description: "Step-by-step handbooks for searching, comparing, and inspecting properties across India.",
    icon: "Compass",
    displayOrder: 1,
  },
  {
    contentType: "GUIDE",
    name: "Seller & Broker Handbooks",
    slug: "seller-broker-handbooks",
    description: "Operational guides for posting properties, passing moderation, and running agency CRM workflows.",
    icon: "Briefcase",
    displayOrder: 2,
  },
  {
    contentType: "GUIDE",
    name: "Financial & Area Reference",
    slug: "financial-area-reference",
    description: "Reference manuals on carpet area measurements, regional land units, and mortgage math.",
    icon: "Ruler",
    displayOrder: 3,
  },
  // HELP Categories
  {
    contentType: "HELP",
    name: "Getting Started",
    slug: "getting-started",
    description: "Navigating property25 search intents, city selectors, and role-based workspaces.",
    icon: "Sparkles",
    displayOrder: 1,
  },
  {
    contentType: "HELP",
    name: "Account & Security",
    slug: "account-security",
    description: "Managing your profile, active sessions, email verification, and password security.",
    icon: "ShieldCheck",
    displayOrder: 2,
  },
  {
    contentType: "HELP",
    name: "Searching & Shortlisting",
    slug: "searching-shortlisting",
    description: "Using dynamic taxonomy filters, map boundaries, saved properties, and search alerts.",
    icon: "Search",
    displayOrder: 3,
  },
  {
    contentType: "HELP",
    name: "Posting & Moderation",
    slug: "posting-moderation",
    description: "Completing the 9-step property wizard, uploading verified media, and tracking moderation status.",
    icon: "PlusCircle",
    displayOrder: 4,
  },
  {
    contentType: "HELP",
    name: "Broker & Agency CRM",
    slug: "broker-agency-crm",
    description: "Managing agency memberships, property assignments, Kanban leads, follow-ups, and site visits.",
    icon: "Users",
    displayOrder: 5,
  },
  {
    contentType: "HELP",
    name: "Enquiries, Visits & Support",
    slug: "enquiries-visits-support",
    description: "How buyer enquiries, site visit confirmations, contact reveals, and support tickets work.",
    icon: "LifeBuoy",
    displayOrder: 6,
  },
] as const;

export const SEED_CONTENT_TAGS: readonly { name: string; slug: string }[] = [
  { name: "RERA Compliance", slug: "rera-compliance" },
  { name: "Carpet Area", slug: "carpet-area" },
  { name: "Home Loan EMI", slug: "home-loan-emi" },
  { name: "First-Time Buyers", slug: "first-time-buyers" },
  { name: "Site Visits", slug: "site-visits" },
  { name: "Rental Yield", slug: "rental-yield" },
  { name: "Commercial Leasing", slug: "commercial-leasing" },
  { name: "Land & Plots", slug: "land-plots" },
  { name: "Brokerage CRM", slug: "brokerage-crm" },
  { name: "Property Posting", slug: "property-posting" },
] as const;

export const SEED_EDITORIAL_ARTICLES: readonly SeedArticleDef[] = [
  // ================= BLOG ARTICLES (8) =================
  {
    contentType: "BLOG",
    slug: "understanding-carpet-built-up-super-built-up-area",
    title: "Carpet Area vs Built-Up vs Super Built-Up Area: A Practical Buyer Breakdown",
    excerpt:
      "Learn how usable floor space differs from wall thickness and common-area loading so you can compare residential apartment prices accurately.",
    summary:
      "A clear engineering and architectural breakdown of RERA carpet area, built-up area, and super built-up loading across Indian residential projects.",
    categorySlug: "property-documentation",
    tagSlugs: ["carpet-area", "rera-compliance", "first-time-buyers"],
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    coverImageAlt: "Contemporary sunlit residential apartment living room",
    readingTimeMinutes: 6,
    authorName: "property25 Editorial Desk",
    authorRole: "Real Estate Research & Documentation",
    isFeatured: true,
    isDemoContent: true,
    publishedAt: "2026-11-10T09:00:00.000Z",
    structuredBlocks: [
      {
        id: "b1-h1",
        type: "heading",
        level: 2,
        text: "Why Area Definitions Matter When Comparing Per-Sq.Ft. Prices",
        anchorId: "why-area-definitions-matter",
      },
      {
        id: "b1-p1",
        type: "paragraph",
        text: "When comparing two residential apartments in the same locality, headline per-square-foot rates can be misleading if one listing quotes price on Super Built-Up Area while another quotes on RERA Carpet Area. Understanding the three standard measurements ensures an apples-to-apples financial comparison.",
      },
      {
        id: "b1-t1",
        type: "table",
        caption: "Comparison of Standard Residential Area Measurements",
        headers: ["Measurement Type", "What Is Included", "What Is Excluded"],
        rows: [
          [
            "Carpet Area",
            "Net usable floor area inside the apartment walls (bedrooms, living, kitchen, bathrooms, internal partitions)",
            "External walls, balconies, utility shafts, elevator lobbies, clubhouse, staircases",
          ],
          [
            "Built-Up Area",
            "Carpet Area + internal/external wall thickness + exclusive balcony/verandah area",
            "Shared lobbies, lifts, corridors, clubhouse, and common amenities",
          ],
          [
            "Super Built-Up Area",
            "Built-Up Area + proportionate share of common areas (lobbies, lifts, corridors)",
            "Open parks or independent commercial zones not allocated to the tower",
          ],
        ],
      },
      {
        id: "b1-c1",
        type: "callout",
        tone: "info",
        title: "Comparing Listings on property25",
        body: "property25 property detail pages display Carpet Area, Built-Up Area, and Super Built-Up Area side by side whenever supplied by the advertiser, allowing you to evaluate effective usable space before requesting a site visit.",
      },
      {
        id: "b1-cl1",
        type: "checklist",
        title: "Buyer Verification Checklist Before Shortlisting",
        items: [
          "Check the Carpet Area in square feet or square metres on the property specification card.",
          "Inspect the uploaded Floor Plan media tab to see room dimensions and balcony layouts.",
          "Use the property25 Area Converter when comparing sq.m., sq.ft., and sq.yd. figures.",
        ],
      },
      {
        id: "b1-cta",
        type: "cta",
        heading: "Convert Between Sq.Ft., Sq.M., Sq.Yd. & Regional Units",
        description: "Use our interactive Area Converter to translate property dimensions accurately.",
        buttonLabel: "Open Area Converter",
        buttonHref: "/resources/area-converter",
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "rera-verification-checklist-indian-home-buyers",
    title: "Structured Due-Diligence & RERA Verification Checklist for Home Buyers",
    excerpt:
      "How to review project registration details, possession timelines, floor plans, and advertiser credentials before scheduling an inspection.",
    summary:
      "Step-by-step guidance on reviewing listing documentation, RERA registration fields, and advertiser verification badges.",
    categorySlug: "home-buying",
    tagSlugs: ["rera-compliance", "first-time-buyers", "site-visits"],
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    coverImageAlt: "Modern high-rise residential towers with landscaped podium",
    readingTimeMinutes: 5,
    authorName: "property25 Editorial Desk",
    authorRole: "Marketplace Standards Team",
    isFeatured: true,
    isDemoContent: true,
    publishedAt: "2026-11-09T10:00:00.000Z",
    structuredBlocks: [
      {
        id: "b2-h1",
        type: "heading",
        level: 2,
        text: "Reviewing Structured Property Specifications First",
        anchorId: "reviewing-structured-specifications",
      },
      {
        id: "b2-p1",
        type: "paragraph",
        text: "Every active property listing on property25 organizes essential disclosures—including possession status, furnishing state, floor number, total floors, parking allocation, and RERA registration status—into a structured specification matrix.",
      },
      {
        id: "b2-l1",
        type: "list",
        style: "numbered",
        items: [
          "Verify whether the property is marked Ready to Move or Under Construction.",
          "Review the RERA registration number disclosed on project or builder listings and cross-verify on your state RERA portal.",
          "Inspect primary photos, floor plans, and site plans in the interactive gallery.",
          "Submit a verified enquiry or site visit request through the Contact Advertiser drawer.",
        ],
      },
      {
        id: "b2-c1",
        type: "callout",
        tone: "disclaimer",
        title: "Important Verification Notice",
        body: "Always verify original title deeds, society no-objection certificates (NOCs), and state RERA portal records independently with qualified legal counsel prior to entering into any financial transaction.",
      },
      {
        id: "b2-cta",
        type: "cta",
        heading: "Browse Verified Active Properties",
        description: "Filter residential apartments, villas, and builder floors by possession status and city.",
        buttonLabel: "Explore Properties",
        buttonHref: "/search?intent=buy",
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "planning-home-loan-emi-and-down-payment-strategy",
    title: "Planning Your Home Loan EMI, Down Payment & Tenure Strategy",
    excerpt:
      "Understand how interest rate changes, loan tenure length, and upfront down payments impact your monthly EMI and total interest outflow.",
    summary:
      "A clear mathematical guide to fixed-rate loan amortization, FOIR limits, and balancing tenure vs monthly EMI commitments.",
    categorySlug: "home-loans-finance",
    tagSlugs: ["home-loan-emi", "first-time-buyers"],
    coverImageUrl: "/images/categories/independent-villas.jpg",
    coverImageAlt: "Contemporary independent residential villa facade",
    readingTimeMinutes: 6,
    authorName: "property25 Editorial Desk",
    authorRole: "Financial Tools Team",
    isFeatured: true,
    isDemoContent: true,
    publishedAt: "2026-11-08T09:30:00.000Z",
    structuredBlocks: [
      {
        id: "b3-h1",
        type: "heading",
        level: 2,
        text: "How Amortizing Home Loans Work",
        anchorId: "how-amortizing-loans-work",
      },
      {
        id: "b3-p1",
        type: "paragraph",
        text: "In a standard amortizing home loan, your monthly Equated Monthly Instalment (EMI) remains constant for a given interest rate, but the internal split between interest and principal shifts over time. During the initial years, interest forms the larger component of each payment; in later years, principal repayment accelerates.",
      },
      {
        id: "b3-cl1",
        type: "checklist",
        title: "Smart Budgeting Rules for Home Buyers",
        items: [
          "Keep total monthly debt obligations (existing EMIs + proposed home loan EMI) within 40%–45% of net monthly income.",
          "Account for upfront non-loan costs including stamp duty, registration charges, and society deposits.",
          "Test shorter vs longer tenures in the EMI Calculator to see total interest impact.",
        ],
      },
      {
        id: "b3-cta",
        type: "cta",
        heading: "Run Your Custom EMI & Affordability Scenarios",
        description: "Calculate exact monthly EMIs and year-by-year repayment schedules instantly.",
        buttonLabel: "Open EMI Calculator",
        buttonHref: "/resources/emi-calculator",
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "essential-questions-to-ask-during-a-residential-site-visit",
    title: "12 Essential Questions to Ask During an In-Person Property Site Visit",
    excerpt:
      "Make the most of your scheduled property inspection with a structured checklist covering utilities, ventilation, parking, and society maintenance.",
    summary:
      "What to inspect on-site and ask the owner, broker, or builder representative when your property25 site visit is confirmed.",
    categorySlug: "home-buying",
    tagSlugs: ["site-visits", "first-time-buyers"],
    coverImageUrl: "/images/categories/builder-floors.jpg",
    coverImageAlt: "Low-rise residential builder floor residence",
    readingTimeMinutes: 5,
    authorName: "property25 Editorial Desk",
    authorRole: "Buyer Experience Team",
    isFeatured: false,
    isDemoContent: true,
    publishedAt: "2026-11-07T11:00:00.000Z",
    structuredBlocks: [
      {
        id: "b4-h1",
        type: "heading",
        level: 2,
        text: "Preparing for Your Confirmed Site Visit",
        anchorId: "preparing-for-site-visit",
      },
      {
        id: "b4-p1",
        type: "paragraph",
        text: "When you request a site visit on property25, your request starts in REQUESTED state and transitions to CONFIRMED once the owner or assigned agency representative approves the slot. Carrying a structured inspection checklist helps you evaluate both the unit and the surrounding neighbourhood objectively.",
      },
      {
        id: "b4-cl1",
        type: "checklist",
        title: "On-Site Inspection Points",
        items: [
          "Verify natural daylight, cross-ventilation, and external noise levels during daytime hours.",
          "Confirm covered vs open parking slot allocation and EV charging readiness.",
          "Ask for the exact monthly maintenance rate per sq.ft. and power backup coverage.",
          "Check water supply source, lift service history, and security access controls.",
        ],
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "evaluating-rental-yield-in-indian-metro-corridors",
    title: "Evaluating Gross vs Net Rental Yield in Indian Residential & Commercial Markets",
    excerpt:
      "Why net rental yield—after accounting for society maintenance, property tax, and vacancy periods—is the metric that matters.",
    summary:
      "Understand how to compute gross and net annual rental yields accurately without relying on unverified return projections.",
    categorySlug: "property-investment",
    tagSlugs: ["rental-yield", "commercial-leasing"],
    coverImageUrl: "/images/cities/bengaluru.jpg",
    coverImageAlt: "Bengaluru commercial and residential corridor skyline",
    readingTimeMinutes: 5,
    authorName: "property25 Editorial Desk",
    authorRole: "Market Research Team",
    isFeatured: false,
    isDemoContent: true,
    publishedAt: "2026-11-06T10:00:00.000Z",
    structuredBlocks: [
      {
        id: "b5-h1",
        type: "heading",
        level: 2,
        text: "Gross Yield vs Net Yield Formula",
        anchorId: "gross-vs-net-yield",
      },
      {
        id: "b5-p1",
        type: "paragraph",
        text: "Gross rental yield divides annual rent by total property acquisition cost. However, real-world property ownership entails recurring outgoings including non-recoverable society maintenance charges, municipal property taxes, and periodic tenant turnover.",
      },
      {
        id: "b5-cta",
        type: "cta",
        heading: "Calculate Gross & Net Rental Yield",
        description: "Model monthly rent, annual expenses, and vacancy assumptions transparently.",
        buttonLabel: "Open Rental Yield Calculator",
        buttonHref: "/resources/rental-yield-calculator",
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "commercial-office-and-retail-leasing-fundamentals",
    title: "Commercial Office, Retail & Warehouse Discovery: Key Specifications to Compare",
    excerpt:
      "From floorplate efficiency and power load to lock-in periods and CAM charges, here is how commercial property search differs from residential.",
    summary:
      "A structured overview of commercial property parameters supported across property25 office, retail, coworking, and warehouse listings.",
    categorySlug: "commercial-real-estate",
    tagSlugs: ["commercial-leasing"],
    coverImageUrl: "/images/categories/commercial-offices.jpg",
    coverImageAlt: "Modern Grade-A commercial glass office tower",
    readingTimeMinutes: 5,
    authorName: "property25 Editorial Desk",
    authorRole: "Commercial Marketplace Desk",
    isFeatured: false,
    isDemoContent: true,
    publishedAt: "2026-11-05T10:00:00.000Z",
    structuredBlocks: [
      {
        id: "b6-h1",
        type: "heading",
        level: 2,
        text: "Evaluating Commercial Workspaces & Retail Units",
        anchorId: "evaluating-commercial-workspaces",
      },
      {
        id: "b6-p1",
        type: "paragraph",
        text: "Commercial property discovery requires evaluating operational readiness alongside location. Whether you are shortlisting a fitted-out Grade-A office floor, a high-street retail showroom, or a logistics warehouse, always verify carpet efficiency, parking ratios, and building compliance.",
      },
      {
        id: "b6-cta",
        type: "cta",
        heading: "Search Commercial Listings",
        description: "Explore offices, retail showrooms, coworking hubs, and industrial spaces.",
        buttonLabel: "Explore Commercial",
        buttonHref: "/search?intent=commercial",
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "tenant-and-landlord-guide-to-residential-rental-agreements",
    title: "Tenant & Landlord Guide to Transparent Residential Rentals & Co-Living",
    excerpt:
      "How clear listing disclosures on security deposits, maintenance charges, furnishing inventories, and notice periods streamline rental onboarding.",
    summary:
      "Best practices for landlords and tenants when coordinating rental enquiries and property handovers.",
    categorySlug: "renting-coliving",
    tagSlugs: ["site-visits", "first-time-buyers"],
    coverImageUrl: "/images/categories/pg-coliving.jpg",
    coverImageAlt: "Bright furnished co-living residence room",
    readingTimeMinutes: 4,
    authorName: "property25 Editorial Desk",
    authorRole: "Rental Experience Desk",
    isFeatured: false,
    isDemoContent: true,
    publishedAt: "2026-11-04T10:00:00.000Z",
    structuredBlocks: [
      {
        id: "b7-h1",
        type: "heading",
        level: 2,
        text: "Setting Clear Expectations on Rental Listings",
        anchorId: "setting-clear-rental-expectations",
      },
      {
        id: "b7-p1",
        type: "paragraph",
        text: "property25 rental and PG/Co-living listings separate monthly rent, refundable security deposit, and monthly maintenance charges into distinct fields so tenants and owners can align on financial terms before scheduling a visit.",
      },
    ],
  },
  {
    contentType: "BLOG",
    slug: "residential-plots-vs-apartments-due-diligence-framework",
    title: "Residential Plots vs Apartments: Comparing Land Dimensions, FSI & Infrastructure",
    excerpt:
      "Key parameters to check when evaluating plotted developments and independent land parcels across Indian growth corridors.",
    summary:
      "Understanding plot area, road width, boundary demarcation, and regional land units when browsing plots on property25.",
    categorySlug: "property-documentation",
    tagSlugs: ["land-plots", "rera-compliance"],
    coverImageUrl: "/images/categories/land-plots.jpg",
    coverImageAlt: "Aerial view of gated residential plotted development",
    readingTimeMinutes: 5,
    authorName: "property25 Editorial Desk",
    authorRole: "Land & Plotted Research",
    isFeatured: false,
    isDemoContent: true,
    publishedAt: "2026-11-03T10:00:00.000Z",
    structuredBlocks: [
      {
        id: "b8-h1",
        type: "heading",
        level: 2,
        text: "Inspecting Plotted Developments",
        anchorId: "inspecting-plotted-developments",
      },
      {
        id: "b8-p1",
        type: "paragraph",
        text: "When evaluating residential plots, always check plot area in square yards or square feet, approach road width, facing direction, and local authority layout approvals.",
      },
      {
        id: "b8-cta",
        type: "cta",
        heading: "Browse Plots & Land Parcels",
        description: "Explore residential plots and land listings across major Indian cities.",
        buttonLabel: "Explore Plots / Land",
        buttonHref: "/search?intent=plots",
      },
    ],
  },

  // ================= REAL ESTATE GUIDES (6) =================
  {
    contentType: "GUIDE",
    slug: "first-time-home-buyer-step-by-step-guide",
    title: "First-Time Home Buyer Step-by-Step Guide on property25",
    excerpt:
      "A complete 6-stage handbook covering budgeting, locality shortlisting, specification comparison, site visits, and documentation readiness.",
    summary:
      "Structured step-by-step handbook helping home seekers move from initial affordability math to confirmed site visits.",
    categorySlug: "buyer-tenant-playbooks",
    tagSlugs: ["first-time-buyers", "home-loan-emi", "site-visits"],
    coverImageUrl: "/images/marketplace-hero.jpg",
    coverImageAlt: "Landscaped residential apartment courtyard",
    readingTimeMinutes: 7,
    authorName: "property25 Knowledge Center",
    authorRole: "Buyer Advisory Guide",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-11T09:00:00.000Z",
    structuredBlocks: [
      {
        id: "g1-h1",
        type: "heading",
        level: 2,
        text: "Step 1: Establish Your Realistic Budget & EMI Envelope",
        anchorId: "step-1-budget-and-emi",
      },
      {
        id: "g1-p1",
        type: "paragraph",
        text: "Start by calculating your comfortable monthly repayment capacity using the property25 Affordability and EMI Calculators. Factor in your available down payment and keep a buffer for registration and interior readiness.",
      },
      {
        id: "g1-h2",
        type: "heading",
        level: 2,
        text: "Step 2: Filter by City, Locality, Purpose & Dynamic Specs",
        anchorId: "step-2-filter-and-shortlist",
      },
      {
        id: "g1-p2",
        type: "paragraph",
        text: "Use the property25 Advanced Search bar to select your city, locality, BHK configuration, furnishing preference, and possession status. Save shortlisted homes to your Buyer Dashboard for side-by-side review.",
      },
      {
        id: "g1-cl1",
        type: "checklist",
        title: "Step 3: Pre-Visit & On-Site Verification Checklist",
        items: [
          "Review Carpet Area, Built-Up Area, and uploaded floor plans on the listing page.",
          "Submit a Site Visit Request with your preferred IST date and time window.",
          "Wait for explicit advertiser confirmation in your Buyer Enquiries portal before travelling.",
          "Verify original property documents and society approvals independently.",
        ],
      },
      {
        id: "g1-cta",
        type: "cta",
        heading: "Start Searching Verified Listings",
        description: "Apply dynamic filters across residential apartments, villas, and plots.",
        buttonLabel: "Go to Property Search",
        buttonHref: "/search?intent=buy",
      },
    ],
  },
  {
    contentType: "GUIDE",
    slug: "how-to-post-and-verify-your-property-on-bhumisetu",
    title: "How to Post, Manage & Track Your Property Listing on property25",
    excerpt:
      "Walk through the 9-step property posting wizard, dynamic category attributes, media uploads, and moderation workflow.",
    summary:
      "Complete operational guide for property owners, brokers, and builders publishing inventory on property25.",
    categorySlug: "seller-broker-handbooks",
    tagSlugs: ["property-posting", "rera-compliance"],
    coverImageUrl: "/images/cities/gurugram.jpg",
    coverImageAlt: "Gurugram residential and commercial skyline",
    readingTimeMinutes: 6,
    authorName: "property25 Knowledge Center",
    authorRole: "Seller Operations Guide",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-11T09:30:00.000Z",
    structuredBlocks: [
      {
        id: "g2-h1",
        type: "heading",
        level: 2,
        text: "The 9-Step Structured Property Posting Workflow",
        anchorId: "nine-step-posting-workflow",
      },
      {
        id: "g2-l1",
        type: "list",
        style: "numbered",
        items: [
          "Select Listing Purpose (Buy, Rent, PG/Co-living) and Property Category.",
          "Choose the specific Property Type to unlock tailored dynamic specification fields.",
          "Pinpoint City, Locality, and Pincode from the verified Indian location hierarchy.",
          "Enter transparent INR pricing, maintenance charges, and area measurements.",
          "Upload high-resolution photos, floor plans, and brochures.",
          "Choose your contact preference (Platform Messaging, Callback, or Verified Business Desk Phone) and submit for moderation.",
        ],
      },
      {
        id: "g2-cta",
        type: "cta",
        heading: "Ready to List Your Property?",
        description: "Save drafts anytime and manage live inventory from your Owner or Broker Console.",
        buttonLabel: "Open Post Property Wizard",
        buttonHref: "/post-property",
      },
    ],
  },
  {
    contentType: "GUIDE",
    slug: "complete-site-visit-and-property-inspection-checklist",
    title: "Complete Site Visit & Physical Property Inspection Checklist",
    excerpt:
      "How to coordinate site visits through property25 and what structural, utility, and neighbourhood factors to verify in person.",
    summary:
      "Field checklist for home buyers and tenants attending scheduled property inspections.",
    categorySlug: "buyer-tenant-playbooks",
    tagSlugs: ["site-visits", "first-time-buyers"],
    coverImageUrl: "/images/cities/mumbai.jpg",
    coverImageAlt: "Mumbai coastal residential towers",
    readingTimeMinutes: 5,
    authorName: "property25 Knowledge Center",
    authorRole: "Inspection Standards",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-10T11:00:00.000Z",
    structuredBlocks: [
      {
        id: "g3-h1",
        type: "heading",
        level: 2,
        text: "How Site Visit Coordination Works",
        anchorId: "site-visit-coordination",
      },
      {
        id: "g3-p1",
        type: "paragraph",
        text: "Every site visit request submitted on a live property25 listing is recorded in Asia/Kolkata (IST) time with your preferred morning, afternoon, or evening slot. You can track confirmation status or cancel with a reason directly from your Buyer Enquiries dashboard.",
      },
    ],
  },
  {
    contentType: "GUIDE",
    slug: "broker-and-real-estate-agency-onboarding-guide",
    title: "Broker & Multi-Agent Real Estate Agency CRM Onboarding Guide",
    excerpt:
      "How independent brokers and multi-agent agencies manage shared inventory, team invitations, property assignments, and Kanban CRM leads.",
    summary:
      "Complete reference for operating the property25 Broker & Agency Workspace.",
    categorySlug: "seller-broker-handbooks",
    tagSlugs: ["brokerage-crm", "property-posting"],
    coverImageUrl: "/images/cities/noida.jpg",
    coverImageAlt: "Noida expressway residential and commercial towers",
    readingTimeMinutes: 6,
    authorName: "property25 Knowledge Center",
    authorRole: "Partner Operations",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-09T12:00:00.000Z",
    structuredBlocks: [
      {
        id: "g4-h1",
        type: "heading",
        level: 2,
        text: "Independent Broker vs Multi-Agent Agency Mode",
        anchorId: "independent-vs-agency-mode",
      },
      {
        id: "g4-p1",
        type: "paragraph",
        text: "Brokers can operate independently or establish a verified Real Estate Agency organization, invite team members (Admin, Manager, Agent, Staff), assign listings without altering legal ownership, and work inbound leads across Table and Kanban views.",
      },
    ],
  },
  {
    contentType: "GUIDE",
    slug: "understanding-home-loan-eligibility-and-foir",
    title: "Understanding Home Loan Eligibility, FOIR & Amortization Schedules",
    excerpt:
      "How lenders evaluate Fixed Obligation to Income Ratio (FOIR) and how you can model principal vs interest repayment across tenures.",
    summary:
      "Educational guide accompanying the property25 EMI and Affordability Calculators.",
    categorySlug: "financial-area-reference",
    tagSlugs: ["home-loan-emi", "first-time-buyers"],
    coverImageUrl: "/images/cities/pune.jpg",
    coverImageAlt: "Pune residential avenue",
    readingTimeMinutes: 5,
    authorName: "property25 Knowledge Center",
    authorRole: "Financial Literacy Desk",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-08T12:00:00.000Z",
    structuredBlocks: [
      {
        id: "g5-h1",
        type: "heading",
        level: 2,
        text: "What Is Fixed Obligation to Income Ratio (FOIR)?",
        anchorId: "what-is-foir",
      },
      {
        id: "g5-p1",
        type: "paragraph",
        text: "FOIR represents the percentage of your monthly income committed toward existing debt obligations plus your proposed home loan EMI. Most financial planning frameworks recommend a 40% to 50% ceiling so household liquidity remains resilient.",
      },
    ],
  },
  {
    contentType: "GUIDE",
    slug: "commercial-and-plotted-property-discovery-guide",
    title: "Commercial & Plotted Property Discovery Guide",
    excerpt:
      "How to use category-specific filters and regional land unit conversions when evaluating offices, retail spaces, warehouses, and land parcels.",
    summary:
      "Reference guide for commercial tenants, investors, and land buyers on property25.",
    categorySlug: "financial-area-reference",
    tagSlugs: ["commercial-leasing", "land-plots"],
    coverImageUrl: "/images/categories/industrial-warehouses.jpg",
    coverImageAlt: "Modern logistics and industrial warehouse park",
    readingTimeMinutes: 5,
    authorName: "property25 Knowledge Center",
    authorRole: "Commercial & Land Desk",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-07T12:00:00.000Z",
    structuredBlocks: [
      {
        id: "g6-h1",
        type: "heading",
        level: 2,
        text: "Contextual Filters for Commercial & Land Categories",
        anchorId: "contextual-filters-commercial-land",
      },
      {
        id: "g6-p1",
        type: "paragraph",
        text: "When you switch search intent to Commercial or Plots / Land on property25, residential-only BHK filters automatically give way to relevant commercial and land parameters.",
      },
    ],
  },

  // ================= HELP CENTER ARTICLES (12) =================
  {
    contentType: "HELP",
    slug: "searching-with-dynamic-filters-and-intents",
    title: "How to Search Properties Using Intents, Cities & Dynamic Filters",
    excerpt:
      "Learn how to switch between Buy, Rent, New Projects, Commercial, PG / Co-living, and Plots / Land while applying locality and budget filters.",
    summary: "Complete guide to using the property25 search bar, filter sidebar, and sorting controls.",
    categorySlug: "getting-started",
    tagSlugs: ["first-time-buyers"],
    coverImageUrl: "/images/marketplace-hero.jpg",
    coverImageAlt: "property25 property discovery",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-12T08:00:00.000Z",
    structuredBlocks: [
      {
        id: "h1-h1",
        type: "heading",
        level: 2,
        text: "Selecting Your Search Intent & City",
        anchorId: "selecting-intent-and-city",
      },
      {
        id: "h1-p1",
        type: "paragraph",
        text: "Use the global city selector in the top header or the 6-tab search bar on the homepage to choose Buy, Rent, New Projects, Commercial, PG / Co-living, or Plots / Land. Filters dynamically adapt to the selected property category.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "saving-properties-and-managing-shortlists",
    title: "Saving Properties to Your Shortlist & Saved Searches",
    excerpt: "How signed-in buyers and tenants bookmark active listings and access them from the Buyer Dashboard.",
    summary: "Managing shortlisted homes in /dashboard/buyer/saved-properties.",
    categorySlug: "searching-shortlisting",
    tagSlugs: ["first-time-buyers"],
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    coverImageAlt: "Saved residential properties",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-12T08:10:00.000Z",
    structuredBlocks: [
      {
        id: "h2-p1",
        type: "paragraph",
        text: "Click the Save button on any active property card or detail page to add the listing to your personal shortlist at /dashboard/buyer/saved-properties. Demo preview cards are read-only and cannot be saved.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "requesting-and-cancelling-site-visits",
    title: "Requesting, Tracking & Cancelling Property Site Visits",
    excerpt: "Understand why site visit requests start as REQUESTED and how advertiser confirmation works in IST.",
    summary: "How to schedule or cancel an in-person property visit from /property/[slug] and /dashboard/buyer/enquiries.",
    categorySlug: "enquiries-visits-support",
    tagSlugs: ["site-visits"],
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    coverImageAlt: "Residential site visit",
    readingTimeMinutes: 4,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-12T08:20:00.000Z",
    structuredBlocks: [
      {
        id: "h3-p1",
        type: "paragraph",
        text: "Open any active listing, click Request Site Visit, choose your preferred date and IST time window, and accept the privacy consent checkbox. Your request is marked REQUESTED until the owner or broker confirms it. You can cancel a pending or confirmed visit anytime from /dashboard/buyer/enquiries.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "posting-property-9-step-wizard",
    title: "How to Post a Property Using the 9-Step Wizard",
    excerpt: "Step-by-step instructions for owners, brokers, and builders creating and submitting listings.",
    summary: "Completing taxonomy, location, pricing, dynamic specs, media uploads, and submission.",
    categorySlug: "posting-moderation",
    tagSlugs: ["property-posting"],
    coverImageUrl: "/images/categories/independent-villas.jpg",
    coverImageAlt: "Posting a property on property25",
    readingTimeMinutes: 4,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: true,
    isDemoContent: false,
    publishedAt: "2026-11-12T08:30:00.000Z",
    structuredBlocks: [
      {
        id: "h4-p1",
        type: "paragraph",
        text: "Eligible Owner, Broker, and Builder accounts can save property drafts at any step in /post-property and submit completed listings for moderation review.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "understanding-listing-moderation-states",
    title: "Understanding Listing Lifecycle & Moderation States",
    excerpt: "What DRAFT, PENDING_MODERATION, CHANGES_REQUESTED, ACTIVE, PAUSED, SOLD, and RENTED mean.",
    summary: "How property25 moderation and seller lifecycle transitions work.",
    categorySlug: "posting-moderation",
    tagSlugs: ["property-posting", "rera-compliance"],
    coverImageUrl: "/images/categories/builder-floors.jpg",
    coverImageAlt: "Property moderation workflow",
    readingTimeMinutes: 4,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T08:40:00.000Z",
    structuredBlocks: [
      {
        id: "h5-p1",
        type: "paragraph",
        text: "When moderation is enabled, submitted listings enter PENDING_MODERATION. If moderators request updates (CHANGES_REQUESTED), review the feedback banner in your property console, edit the listing, and resubmit.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "managing-owner-enquiries-inbox",
    title: "Managing Buyer Enquiries & Visits in the Owner Portal",
    excerpt: "How property owners respond to enquiries, set follow-up reminders, and confirm site visits.",
    summary: "Using /dashboard/owner/enquiries to manage home-seeker outreach.",
    categorySlug: "enquiries-visits-support",
    tagSlugs: ["site-visits"],
    coverImageUrl: "/images/cities/delhi-ncr.jpg",
    coverImageAlt: "Owner portal enquiries",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T08:50:00.000Z",
    structuredBlocks: [
      {
        id: "h6-p1",
        type: "paragraph",
        text: "Navigate to /dashboard/owner/enquiries to view buyer messages, update enquiry status, schedule follow-up reminders, and confirm or reschedule site visit requests.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "broker-agency-team-invitations-and-roles",
    title: "Broker Agency Setup, Team Invitations & Role Permissions",
    excerpt: "Understanding Owner, Admin, Manager, Agent, and read-only Staff permissions in an agency workspace.",
    summary: "How single-use expiring agency invitations and property assignments work.",
    categorySlug: "broker-agency-crm",
    tagSlugs: ["brokerage-crm"],
    coverImageUrl: "/images/categories/commercial-offices.jpg",
    coverImageAlt: "Broker agency workspace",
    readingTimeMinutes: 4,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T09:00:00.000Z",
    structuredBlocks: [
      {
        id: "h7-p1",
        type: "paragraph",
        text: "Agency Owners and Admins can invite team members via expiring hashed invitation tokens. Managers can assign listings and leads to active Agents, while Staff accounts have read-only visibility with buyer contact fields masked.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "broker-crm-kanban-and-follow-ups",
    title: "Using the Broker CRM Kanban Pipeline & Follow-Up Queue",
    excerpt: "How to transition lead stages, record qualification notes, and complete IST follow-up tasks.",
    summary: "Operating /dashboard/broker/leads and /dashboard/broker/leads/[id].",
    categorySlug: "broker-agency-crm",
    tagSlugs: ["brokerage-crm"],
    coverImageUrl: "/images/cities/hyderabad.jpg",
    coverImageAlt: "Broker CRM pipeline",
    readingTimeMinutes: 4,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T09:10:00.000Z",
    structuredBlocks: [
      {
        id: "h8-p1",
        type: "paragraph",
        text: "Switch seamlessly between Table view, Kanban Pipeline view, and the Follow-Ups Queue in /dashboard/broker/leads. Internal agency notes remain strictly private to your brokerage team.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "authorized-phone-desk-reveal-privacy",
    title: "How Contact Privacy & Authorized Phone Desk Reveal Work",
    excerpt: "Why personal owner and buyer phone numbers are never exposed in public HTML or search cards.",
    summary: "Privacy safeguards for home seekers and property advertisers.",
    categorySlug: "account-security",
    tagSlugs: ["rera-compliance"],
    coverImageUrl: "/images/auth/auth-architecture.jpg",
    coverImageAlt: "Privacy and contact protection",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T09:20:00.000Z",
    structuredBlocks: [
      {
        id: "h9-p1",
        type: "paragraph",
        text: "property25 never exposes personal seller phone numbers or street addresses on public listing cards. A business desk phone is revealed only when the advertiser explicitly selects BUSINESS_PHONE preference and the viewer grants contact consent.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "account-sessions-and-password-security",
    title: "Managing Active Sessions, Password Security & Role Switching",
    excerpt: "How to review active login sessions, revoke unfamiliar devices, and update account credentials.",
    summary: "Security controls in /dashboard/sessions and /dashboard/settings.",
    categorySlug: "account-security",
    tagSlugs: ["first-time-buyers"],
    coverImageUrl: "/images/auth/auth-architecture.jpg",
    coverImageAlt: "Account security controls",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T09:30:00.000Z",
    structuredBlocks: [
      {
        id: "h10-p1",
        type: "paragraph",
        text: "Visit /dashboard/sessions to inspect active browser sessions and revoke other devices immediately.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "using-emi-area-and-yield-calculators",
    title: "Using the Property EMI, Affordability, Area & Rental Yield Calculators",
    excerpt: "How our financial and land unit calculators work locally without storing sensitive personal financial inputs.",
    summary: "Reference guide to /resources calculators and formulas.",
    categorySlug: "getting-started",
    tagSlugs: ["home-loan-emi", "carpet-area", "rental-yield"],
    coverImageUrl: "/images/categories/coworking-spaces.jpg",
    coverImageAlt: "Property calculators",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T09:40:00.000Z",
    structuredBlocks: [
      {
        id: "h11-p1",
        type: "paragraph",
        text: "All four calculators under /resources compute instant mathematical estimates in your browser without storing personal income or banking details on our servers.",
      },
    ],
  },
  {
    contentType: "HELP",
    slug: "submitting-and-tracking-support-tickets",
    title: "Submitting a Contact Request or Support Ticket",
    excerpt: "How to contact platform support, report inaccurate listing details, and track ticket replies.",
    summary: "Using /contact, /support, and /dashboard/support.",
    categorySlug: "enquiries-visits-support",
    tagSlugs: ["first-time-buyers"],
    coverImageUrl: "/images/cities/chennai.jpg",
    coverImageAlt: "Customer support desk",
    readingTimeMinutes: 3,
    authorName: "property25 Support Team",
    authorRole: "Platform Help Center",
    isFeatured: false,
    isDemoContent: false,
    publishedAt: "2026-11-12T09:50:00.000Z",
    structuredBlocks: [
      {
        id: "h12-p1",
        type: "paragraph",
        text: "Submit technical, account, listing, or partnership queries on /contact or /support to receive a unique ticket reference (e.g., BHM-SUP-...). Signed-in users can view and reply to their tickets at /dashboard/support.",
      },
    ],
  },
] as const;

export const SEED_FAQ_CATEGORIES: readonly SeedFaqCategoryDef[] = [
  {
    slug: "general",
    name: "General Platform",
    description: "Core questions about property25 and supported Indian markets.",
    displayOrder: 1,
  },
  {
    slug: "buyers-tenants",
    name: "Buyers & Tenants",
    description: "Searching, filtering, shortlisting, and comparing residential or commercial listings.",
    displayOrder: 2,
  },
  {
    slug: "property-owners",
    name: "Property Owners",
    description: "Posting properties, managing listing status, and handling home-seeker enquiries.",
    displayOrder: 3,
  },
  {
    slug: "brokers-agencies",
    name: "Brokers & Agencies",
    description: "Agency onboarding, team roles, shared inventory assignments, and Lead CRM.",
    displayOrder: 4,
  },
  {
    slug: "builders",
    name: "Builders & Developers",
    description: "Supported builder account capabilities, verification, and portfolio management.",
    displayOrder: 5,
  },
  {
    slug: "property-posting",
    name: "Property Posting & Media",
    description: "Using the 9-step wizard, dynamic taxonomy fields, media uploads, and moderation.",
    displayOrder: 6,
  },
  {
    slug: "enquiries-site-visits",
    name: "Enquiries & Site Visits",
    description: "Contacting advertisers, callback requests, IST site visit coordination, and privacy.",
    displayOrder: 7,
  },
  {
    slug: "calculators-tools",
    name: "Calculators & Area Tools",
    description: "EMI, Affordability, Area Converter, and Rental Yield calculation methodology.",
    displayOrder: 8,
  },
  {
    slug: "privacy-safety",
    name: "Privacy, Security & Support",
    description: "Data protection, contact masking, reporting inaccurate listings, and support tickets.",
    displayOrder: 9,
  },
] as const;

export const SEED_FAQ_ITEMS: readonly SeedFaqItemDef[] = [
  {
    categorySlug: "general",
    question: "What types of properties can I discover on property25?",
    answer:
      "property25 supports residential apartments, independent villas, builder floors, commercial offices, retail showrooms, coworking spaces, industrial warehouses, PG/co-living accommodations, and residential plots across major Indian cities.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "home", "about", "how-it-works"],
  },
  {
    categorySlug: "general",
    question: "Does property25 display fabricated listing counts or fake inventory?",
    answer:
      "No. Public search results and city counts reflect only active, moderation-approved PostgreSQL listings. Illustrative sample cards are strictly isolated behind explicit Demo Preview labels with enquiries disabled.",
    displayOrder: 2,
    isFeatured: true,
    pageScopes: ["faq", "about"],
  },
  {
    categorySlug: "buyers-tenants",
    question: "Do I need an account to browse and filter properties?",
    answer:
      "You can search, filter, sort, and inspect public property detail pages as a guest. Signing in lets you save properties to your shortlist, save search alerts, track enquiry stages in /dashboard/buyer/enquiries, and manage support tickets.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "for-buyers", "how-it-works"],
  },
  {
    categorySlug: "buyers-tenants",
    question: "How do dynamic property filters work on the search page?",
    answer:
      "When you select a listing purpose (Buy, Rent, PG, Commercial, Plots) and property category, property25 loads the applicable filter schema—showing BHK and furnishing filters for homes while showing commercial or plot parameters where relevant.",
    displayOrder: 2,
    isFeatured: false,
    pageScopes: ["faq", "for-buyers"],
  },
  {
    categorySlug: " buyers-tenants".trim(),
    question: "Can I compare Carpet Area and Super Built-Up Area on a listing?",
    answer:
      "Yes. Property detail pages present Carpet Area, Built-Up Area, and Super Built-Up Area distinctly in the Price & Area Breakdown section whenever provided by the advertiser.",
    displayOrder: 3,
    isFeatured: false,
    pageScopes: ["faq", "for-buyers"],
  },
  {
    categorySlug: "property-owners",
    question: "How do I post my property as an individual homeowner or landlord?",
    answer:
      "Register or sign in with an Owner role, open /post-property, and complete the 9-step guided wizard. You can save drafts at any step and manage your listings from /dashboard/owner/properties.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "for-owners", "how-it-works"],
  },
  {
    categorySlug: "property-owners",
    question: "Is my personal phone number or private street address shown publicly?",
    answer:
      "Never. Public property cards and detail pages omit your personal email, phone number, and private street address. You control whether buyers reach you via platform enquiries, callback requests, or an authorized business phone desk.",
    displayOrder: 2,
    isFeatured: true,
    pageScopes: ["faq", "for-owners", "privacy-safety"],
  },
  {
    categorySlug: "property-owners",
    question: "How do I pause or mark my property as Sold or Rented?",
    answer:
      "From /dashboard/owner/properties, use the lifecycle action buttons on any active listing to Pause, Resume, or mark the property as Sold or Rented. Public search visibility updates immediately.",
    displayOrder: 3,
    isFeatured: false,
    pageScopes: ["faq", "for-owners"],
  },
  {
    categorySlug: "brokers-agencies",
    question: "Can I manage a multi-agent real estate agency on property25?",
    answer:
      "Yes. Verified brokers can create a Real Estate Agency workspace (/dashboard/broker/agency), invite team members with role-based permissions (Owner, Admin, Manager, Agent, Staff), and assign properties or CRM leads across agents.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "for-brokers", "how-it-works"],
  },
  {
    categorySlug: "brokers-agencies",
    question: "Does assigning a listing to an agent change the legal owner of the property?",
    answer:
      "No. Operational property assignments (PropertyAssignment) route day-to-day enquiries and CRM tasks to the assigned agent while preserving the canonical Property.ownerId and listedById records.",
    displayOrder: 2,
    isFeatured: false,
    pageScopes: ["faq", "for-brokers"],
  },
  {
    categorySlug: "brokers-agencies",
    question: "Are internal agency CRM notes visible to buyers or property owners?",
    answer:
      "No. Lead notes created inside /dashboard/broker/leads/[id] are strictly scoped to authorized members of your brokerage and are never included in buyer or owner API responses.",
    displayOrder: 3,
    isFeatured: false,
    pageScopes: ["faq", "for-brokers"],
  },
  {
    categorySlug: "builders",
    question: "What capabilities are currently supported for Builder accounts?",
    answer:
      "Existing Builder accounts can submit business verification credentials, post and manage property inventory through the 9-step wizard (/dashboard/builder/properties), and receive buyer enquiries.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "for-builders", "how-it-works"],
  },
  {
    categorySlug: "property-posting",
    question: "What media formats are supported when uploading property photos and floor plans?",
    answer:
      "property25 validates uploaded files via server-side magic-byte inspection, supporting JPEG, PNG, and WEBP for photos/floor plans, PDF for brochures and floor plans, and MP4/WebM for walkthrough videos. SVG uploads are blocked for security.",
    displayOrder: 1,
    isFeatured: false,
    pageScopes: ["faq", "for-owners", "for-brokers"],
  },
  {
    categorySlug: "property-posting",
    question: "Why is my submitted listing in PENDING_MODERATION status?",
    answer:
      "To maintain marketplace quality, submitted listings are reviewed by platform moderators before becoming publicly searchable. You receive an in-app notification as soon as your listing is approved or if changes are requested.",
    displayOrder: 2,
    isFeatured: false,
    pageScopes: ["faq", "for-owners"],
  },
  {
    categorySlug: "enquiries-site-visits",
    question: "Does submitting a Site Visit request immediately confirm an appointment?",
    answer:
      "No. A site visit request is saved as REQUESTED with your preferred IST date and time window. It becomes CONFIRMED only after the property owner or assigned broker explicitly approves the slot.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "for-buyers", "how-it-works", "help"],
  },
  {
    categorySlug: "enquiries-site-visits",
    question: "How are duplicate enquiries prevented?",
    answer:
      "property25 uses client idempotency keys and a configurable cooldown window so accidental double-clicks or repeated submissions for the same property do not create duplicate CRM leads.",
    displayOrder: 2,
    isFeatured: false,
    pageScopes: ["faq", "for-brokers"],
  },
  {
    categorySlug: "calculators-tools",
    question: "Are the EMI and Affordability Calculator results a loan sanction offer?",
    answer:
      "No. All calculator outputs are illustrative mathematical estimates based on user-supplied inputs and standard amortization formulas. Actual home loan terms depend on your lender's credit underwriting.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "calculators"],
  },
  {
    categorySlug: "calculators-tools",
    question: "Why does the Area Converter list multiple regional options for Bigha?",
    answer:
      "Unlike standard units (Sq.Ft., Sq.M., Acre, Hectare), traditional units like Bigha vary significantly by state and revenue district across India. property25 requires selecting the specific regional standard rather than assuming one universal value.",
    displayOrder: 2,
    isFeatured: true,
    pageScopes: ["faq", "calculators"],
  },
  {
    categorySlug: "calculators-tools",
    question: "Do the financial calculators store my income or loan inputs on the server?",
    answer:
      "No. All calculations run directly in your browser without persisting personal income or financial figures to PostgreSQL.",
    displayOrder: 3,
    isFeatured: false,
    pageScopes: ["faq", "calculators"],
  },
  {
    categorySlug: "privacy-safety",
    question: "How do I report inaccurate listing information or request platform support?",
    answer:
      "Use the Contact & Support form at /contact or /report-listing to submit a ticket with the listing reference code. Every submission generates a unique PostgreSQL support ticket reference.",
    displayOrder: 1,
    isFeatured: true,
    pageScopes: ["faq", "help"],
  },
] as const;

export const SEED_CORPORATE_AND_POLICY_CMS_PAGES: readonly CmsPageInput[] = [
  // 1. ABOUT US (/about) — All 8 required sections
  {
    slug: "about",
    title: "About property25",
    summary:
      "property25 is a structured Indian real estate discovery, property posting, and brokerage workflow platform built for buyers, tenants, owners, brokers, and builders.",
    seoTitle: "About property25 | Structured Indian Real Estate Marketplace",
    seoDescription:
      "Discover how property25 connects home seekers, property owners, real estate agencies, and builders through structured property data and privacy-first workflows.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "about-split-hero",
        type: "SPLIT_HERO",
        heading: "About property25",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "property25",
          heading: "Structured Real Estate Discovery & Workflows Across India",
          description:
            "property25 brings clarity to Indian property discovery, listing management, and buyer-advertiser connectivity—combining taxonomy-driven search with privacy-first enquiry and CRM workflows.",
          primaryButtonLabel: "Explore Properties",
          primaryButtonHref: "/search?intent=buy",
          secondaryButtonLabel: "Post a Property",
          secondaryButtonHref: "/post-property",
          imageUrl: "/images/marketplace-hero.jpg",
          imageAlt: "Contemporary Indian residential apartment architecture and courtyard",
          imagePosition: "right",
          badges: [
            "Structured Taxonomy",
            "Privacy-First Contact",
            "Multi-Role Portals",
          ],
        },
      },
      {
        key: "about-platform-overview",
        type: "TEXT_IMAGE",
        heading: "Purpose-Built for Indian Real Estate Transactions",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Section 02 · Platform Overview",
          body: "Real estate decisions require accurate area disclosures, clear location hierarchies, and reliable communication between home seekers and property representatives.\n\nproperty25 is engineered around structured property data—separating RERA carpet area, built-up area, and super built-up area, organizing cities and localities hierarchically, and routing enquiries directly to verified owners and authorized agency representatives without exposing personal phone numbers publicly.",
          bulletPoints: [
            "Dedicated discovery flows for Buy, Rent, New Projects, Commercial, PG / Co-living, and Plots / Land.",
            "Consent-gated advertiser communication with IST site visit coordination.",
            "Role-specific workspaces for Buyers, Tenants, Owners, Independent Brokers, Agencies, and Builders.",
          ],
          imageUrl: "/images/hero/luxury-living-interior.jpg",
          imageAlt: "Sunlit contemporary Indian residential living room",
          imageCaption: "Structured disclosures across residential, commercial, and plotted categories.",
          imagePosition: "left",
          buttonLabel: "See How property25 Works",
          buttonHref: "/how-it-works",
        },
      },
      {
        key: "about-mission-vision",
        type: "FEATURE_GRID",
        heading: "Our Mission & Architectural Vision",
        sortOrder: 2,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Our Mission — Transparent Property Information",
              description:
                "Enable every home buyer, tenant, owner, and real estate professional to evaluate properties using verifiable specifications, clear pricing breakdowns, and honest moderation states.",
            },
            {
              title: "Our Vision — Connected Role Workspaces",
              description:
                "Bridge public property discovery with structured post-enquiry workflows—so site visits, follow-ups, and listing updates stay synchronized across Buyer, Owner, and Broker portals.",
            },
            {
              title: "Responsible Data & Privacy Standards",
              description:
                "Protect homeowner and home-seeker contact privacy by default, recording explicit consent before sharing details and never fabricating inventory or unverified market claims.",
            },
          ],
        },
      },
      {
        key: "about-platform-ecosystem",
        type: "ROLE_ECOSYSTEM",
        heading: "The property25 Platform Ecosystem",
        sortOrder: 3,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Section 04 · Multi-Role Architecture",
          description:
            "Every participant in the property lifecycle receives a tailored workspace connected to the same canonical PostgreSQL inventory.",
          roles: [
            {
              roleKey: "BUYER",
              title: "Home Buyers",
              subtitle: "Residential & Plotted Discovery",
              description:
                "Filter properties by locality, budget, BHK, possession status, and RERA details; shortlist favourites and track site visit confirmations.",
              highlights: ["Dynamic Category Filters", "Saved Shortlists", "IST Site Visit Tracker"],
              imageUrl: "/images/categories/residential-apartments.jpg",
              ctaLabel: "Buyer Guide",
              ctaHref: "/for-buyers",
            },
            {
              roleKey: "TENANT",
              title: "Tenants & Co-Living Seekers",
              subtitle: "Homes, Flats & Managed PGs",
              description:
                "Compare monthly rent, security deposit, maintenance charges, furnishing state, and PG sharing options transparently.",
              highlights: ["Deposit & Rent Breakdown", "PG Sharing Filters", "Direct Enquiries"],
              imageUrl: "/images/categories/pg-coliving.jpg",
              ctaLabel: "Explore Rentals",
              ctaHref: "/search?intent=rent",
            },
            {
              roleKey: "OWNER",
              title: "Property Owners & Landlords",
              subtitle: "Direct Listing & Enquiry Console",
              description:
                "Publish properties through the 9-step wizard, control contact privacy preferences, view qualified traffic analytics, and confirm site visits.",
              highlights: ["9-Step Posting Wizard", "Privacy Controls", "Owner Enquiry Inbox"],
              imageUrl: "/images/categories/independent-villas.jpg",
              ctaLabel: "For Owners",
              ctaHref: "/for-owners",
            },
            {
              roleKey: "BROKER",
              title: "Brokers & Real Estate Agencies",
              subtitle: "Team Inventory & Kanban Lead CRM",
              description:
                "Operate independently or manage a multi-agent agency with team invitations, property assignments, Kanban lead pipelines, and follow-up queues.",
              highlights: ["Multi-Agent RBAC", "Kanban Lead Pipeline", "Follow-Up Reminders"],
              imageUrl: "/images/categories/commercial-offices.jpg",
              ctaLabel: "For Brokers",
              ctaHref: "/for-brokers",
            },
            {
              roleKey: "BUILDER",
              title: "Builders & Developers",
              subtitle: "Verified Portfolio Listings",
              description:
                "Complete business verification, publish residential or commercial inventory with RERA disclosures, and manage buyer enquiries.",
              highlights: ["Business Verification", "Structured Specs", "Enquiry Routing"],
              imageUrl: "/images/cities/gurugram.jpg",
              ctaLabel: "For Builders",
              ctaHref: "/for-builders",
            },
          ],
        },
      },
      {
        key: "about-why-bhumisetu",
        type: "FEATURE_GRID",
        heading: "Why property25 — Implemented Capabilities",
        sortOrder: 4,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Taxonomy-Driven Property Search",
              description:
                "Dynamic field definitions adapt search filters and posting forms to Residential, Commercial, PG/Co-living, and Land/Plot categories.",
            },
            {
              title: "9-Step Guided Property Posting",
              description:
                "Draft persistence, server-side magic-byte media validation, cover photo selection, and structured moderation review.",
            },
            {
              title: "Privacy-First Advertiser Connectivity",
              description:
                "Explicit consent logging, idempotency protection, cooldown deduplication, and authorized business desk phone reveals.",
            },
            {
              title: "Multi-Agent Brokerage & CRM",
              description:
                "Expiring HMAC-SHA256 agency invitations, property assignments, Table & Kanban lead views, internal notes, and IST follow-ups.",
            },
            {
              title: "Financial & Area Calculators",
              description:
                "Interactive EMI, Affordability, Area Converter (with state-specific regional units), and Gross/Net Rental Yield calculators.",
            },
            {
              title: "Editorial CMS & Knowledge Center",
              description:
                "Searchable Help Center, Real Estate Blog, Buyer/Seller Guides, and a structured Dynamic Page Builder with revision history.",
            },
          ],
        },
      },
      {
        key: "about-values",
        type: "FEATURE_GRID",
        heading: "Our Core Operating Principles",
        sortOrder: 5,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Transparency Over Hype",
              description:
                "We never display fabricated listing counters, fake testimonials, or unverified investment return promises.",
            },
            {
              title: "Simplicity in Complex Workflows",
              description:
                "From multi-step property posting to site visit coordination, every action has a clear status and audit trail.",
            },
            {
              title: "Accessibility & Responsive Design",
              description:
                "Engineered for fast, readable performance across mobile phones, tablets, and desktop workstations.",
            },
          ],
        },
      },
      {
        key: "about-team-governance",
        type: "CALLOUT",
        heading: "Team & Corporate Governance Disclosure",
        sortOrder: 6,
        isEnabled: true,
        assetId: null,
        payload: {
          tone: "compliance",
          badgeLabel: "Verified Governance Policy",
          body: "In accordance with property25 platform integrity standards, only verified executive and operational team profiles authorized by platform administration are published on this page. No fictional founder profiles or unverified headcount statistics are displayed.",
          buttonLabel: "Contact Platform Support",
          buttonHref: "/contact",
        },
      },
      {
        key: "about-final-cta",
        type: "CONTACT_SUPPORT_CTA",
        heading: "Start Exploring or Listing on property25",
        sortOrder: 7,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Ready to Begin?",
          description:
            "Browse active properties across Indian cities, publish your listing through our guided wizard, or reach out to our support desk.",
          primaryLabel: "Explore Properties",
          primaryHref: "/search?intent=buy",
          secondaryLabel: "Contact Us",
          secondaryHref: "/contact",
          supportNote: "Need assistance with an account or listing? Visit /help or /support.",
        },
      },
    ],
  },

  // 2. HOW IT WORKS (/how-it-works)
  {
    slug: "how-it-works",
    title: "How property25 Works — Step-by-Step Workflows",
    summary:
      "Understand how Buyers, Tenants, Property Owners, Real Estate Brokers, and Builders use property25 from discovery to site visits.",
    seoTitle: "How It Works | property25",
    seoDescription:
      "Step-by-step guide to searching properties, requesting site visits, posting listings, and managing brokerage CRM leads on property25.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "hiw-hero",
        type: "SPLIT_HERO",
        heading: "How property25 Works",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Platform Workflows",
          heading: "Clear, Step-by-Step Workflows for Every Real Estate Role",
          description:
            "Whether you are searching for a family apartment, listing an independent house, or running a multi-agent brokerage, property25 connects every step with real database state.",
          primaryButtonLabel: "Search Properties",
          primaryButtonHref: "/search?intent=buy",
          secondaryButtonLabel: "Post Property",
          secondaryButtonHref: "/post-property",
          imageUrl: "/images/categories/residential-apartments.jpg",
          imageAlt: "Modern residential apartment complex",
          imagePosition: "right",
          badges: ["For Buyers", "For Owners", "For Brokers", "For Builders"],
        },
      },
      {
        key: "hiw-buyers-steps",
        type: "PROCESS_STEPS",
        heading: "For Buyers & Tenants — 6 Steps from Search to Site Visit",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Home Seekers",
          description: "Discover, compare, and inspect properties with full transparency.",
          steps: [
            {
              stepNumber: 1,
              title: "Search by Intent & City",
              description: "Choose Buy, Rent, New Projects, Commercial, PG, or Plots and select your target city or locality.",
              badgeLabel: "Discovery",
              ctaLabel: "Open Search",
              ctaHref: "/search?intent=buy",
            },
            {
              stepNumber: 2,
              title: "Apply Dynamic Filters",
              description: "Refine results by budget, BHK, carpet area, possession status, furnishing, and verified badges.",
              badgeLabel: "Filters",
            },
            {
              stepNumber: 3,
              title: "Inspect Structured Details & Media",
              description: "Review carpet vs built-up area, floor plans, amenities, and locality context on the detail page.",
              badgeLabel: "Evaluation",
            },
            {
              stepNumber: 4,
              title: "Shortlist & Run Calculators",
              description: "Save favourite listings to your account and estimate monthly outgoings with our EMI & Yield calculators.",
              badgeLabel: "Planning",
              ctaLabel: "Calculators",
              ctaHref: "/resources",
            },
            {
              stepNumber: 5,
              title: "Contact the Advertiser Privately",
              description: "Send a verified enquiry or callback request with explicit consent protection.",
              badgeLabel: "Outreach",
            },
            {
              stepNumber: 6,
              title: "Coordinate Your In-Person Site Visit",
              description: "Request a preferred IST visit slot and track advertiser confirmation in /dashboard/buyer/enquiries.",
              badgeLabel: "Site Visit",
            },
          ],
        },
      },
      {
        key: "hiw-owners-steps",
        type: "PROCESS_STEPS",
        heading: "For Property Owners & Landlords — 6 Steps to Manage Inventory",
        sortOrder: 2,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Owners & Landlords",
          description: "Publish verified property listings while protecting your personal contact details.",
          steps: [
            {
              stepNumber: 1,
              title: "Create a Self Owner Account",
              description: "Register as Self Owner and configure your ownership profile.",
              badgeLabel: "Account",
              ctaLabel: "Register",
              ctaHref: "/register",
            },
            {
              stepNumber: 2,
              title: "Complete the 9-Step Property Wizard",
              description: "Enter category, location, pricing, area breakdown, and dynamic specifications.",
              badgeLabel: "Posting",
              ctaLabel: "Post Property",
              ctaHref: "/post-property",
            },
            {
              stepNumber: 3,
              title: "Upload Verified Photos & Floor Plans",
              description: "Add property photographs, floor plans, and brochures validated via magic-byte checks.",
              badgeLabel: "Media",
            },
            {
              stepNumber: 4,
              title: "Submit for Moderation Approval",
              description: "Track moderation review status and respond to any requested clarifications.",
              badgeLabel: "Moderation",
            },
            {
              stepNumber: 5,
              title: "Monitor Views & Manage Lifecycle",
              description: "Inspect qualified property views and pause, resume, or mark listings Sold/Rented.",
              badgeLabel: "Analytics",
            },
            {
              stepNumber: 6,
              title: "Respond to Enquiries & Confirm Visits",
              description: "Use /dashboard/owner/enquiries to update status, set reminders, and confirm site visits.",
              badgeLabel: "Enquiries",
            },
          ],
        },
      },
      {
        key: "hiw-brokers-steps",
        type: "PROCESS_STEPS",
        heading: "For Brokers & Real Estate Agencies — 6 Steps to Scale Operations",
        sortOrder: 3,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Brokers & Agencies",
          description: "Manage shared agency inventory, team permissions, and full-lifecycle CRM leads.",
          steps: [
            {
              stepNumber: 1,
              title: "Register as a Broker",
              description: "Create your broker account and configure your professional operating profile.",
              badgeLabel: "Onboarding",
            },
            {
              stepNumber: 2,
              title: "Complete Business Verification",
              description: "Submit RERA and agency credentials for Super Admin verification review.",
              badgeLabel: "Compliance",
            },
            {
              stepNumber: 3,
              title: "Establish Your Agency & Invite Agents",
              description: "Create an agency workspace and invite Admins, Managers, Agents, and Staff via expiring links.",
              badgeLabel: "Team",
            },
            {
              stepNumber: 4,
              title: "Publish & Assign Shared Inventory",
              description: "Post properties under your agency and assign operational responsibility to active agents.",
              badgeLabel: "Inventory",
            },
            {
              stepNumber: 5,
              title: "Work Leads in Table or Kanban View",
              description: "Qualify buyer enquiries, transition pipeline stages, and record private internal notes.",
              badgeLabel: "CRM Pipeline",
            },
            {
              stepNumber: 6,
              title: "Track Follow-Ups, Visits & Conversion",
              description: "Manage IST follow-up queues, confirm site visits, and review agent conversion metrics.",
              badgeLabel: "Execution",
            },
          ],
        },
      },
      {
        key: "hiw-builders-callout",
        type: "CALLOUT",
        heading: "For Builders & Developers — Supported Capabilities",
        sortOrder: 4,
        isEnabled: true,
        assetId: null,
        payload: {
          tone: "info",
          badgeLabel: "Builder Scope",
          body: "Existing Builder accounts can submit corporate verification credentials, publish residential and commercial units through the 9-step property posting system (/dashboard/builder/properties), and receive routed buyer enquiries. Dedicated multi-tower project microsite packages are not advertised until released.",
          buttonLabel: "Explore Builder Onboarding",
          buttonHref: "/for-builders",
        },
      },
    ],
  },

  // 3. FOR BUYERS (/for-buyers)
  {
    slug: "for-buyers",
    title: "property25 for Home Buyers & Tenants",
    summary:
      "Discover verified residential, commercial, PG, and plotted properties with structured area disclosures, interactive calculators, and IST site visit tracking.",
    seoTitle: "For Buyers & Tenants | property25 Property Discovery",
    seoDescription:
      "Search properties across Indian cities with dynamic filters, carpet area breakdowns, EMI calculators, and tracked site visit requests.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "buyers-hero",
        type: "SPLIT_HERO",
        heading: "For Buyers & Tenants",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Buyer & Tenant Experience",
          heading: "Clarity at Every Step of Your Property Search",
          description:
            "Compare properties using structured RERA carpet area disclosures, dynamic category filters, financial calculators, and tracked site visit appointments.",
          primaryButtonLabel: "Explore Properties",
          primaryButtonHref: "/search?intent=buy",
          secondaryButtonLabel: "Try EMI Calculator",
          secondaryButtonHref: "/resources/emi-calculator",
          imageUrl: "/images/hero/luxury-living-interior.jpg",
          imageAlt: "Modern residential apartment interior",
          imagePosition: "right",
          badges: ["Dynamic Filters", "Saved Shortlists", "Site Visit Tracker"],
        },
      },
      {
        key: "buyers-features",
        type: "FEATURE_GRID",
        heading: "Built for Informed Property Decisions",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Dynamic Category & Locality Filters",
              description: "Filter across Buy, Rent, New Projects, Commercial, PG/Co-living, and Plots with real-time URL state.",
            },
            {
              title: "Transparent Price & Area Breakdown",
              description: "Inspect Carpet Area, Built-Up Area, Super Built-Up Area, security deposits, and maintenance charges.",
            },
            {
              title: "Saved Properties & Search Alerts",
              description: "Bookmark active properties to /dashboard/buyer/saved-properties and save recurring search criteria.",
            },
            {
              title: "Privacy-First Advertiser Outreach",
              description: "Send enquiries, request callbacks, or reveal authorized business desk phones with explicit consent.",
            },
            {
              title: "Tracked Site Visit Coordination",
              description: "Request preferred IST visit windows and see when the advertiser confirms your appointment.",
            },
            {
              title: "Pure Financial & Area Calculators",
              description: "Calculate monthly EMIs, FOIR affordability, area conversions, and rental yields without data tracking.",
            },
          ],
        },
      },
      {
        key: "buyers-cta",
        type: "CTA",
        heading: "Start Shortlisting Properties Today",
        sortOrder: 2,
        isEnabled: true,
        assetId: null,
        payload: {
          description: "Browse active residential, commercial, and land listings across major Indian cities.",
          buttonLabel: "Explore Properties",
          buttonHref: "/search?intent=buy",
        },
      },
    ],
  },

  // 4. FOR OWNERS (/for-owners)
  {
    slug: "for-owners",
    title: "property25 for Property Owners & Landlords",
    summary:
      "Post residential, commercial, PG, or plot listings with full contact privacy controls, qualified traffic analytics, and a dedicated Owner Enquiry Inbox.",
    seoTitle: "For Property Owners & Landlords | Post Property on property25",
    seoDescription:
      "Publish and manage your property listings on property25 with guided 9-step posting, moderation tracking, and site visit coordination.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "owners-hero",
        type: "SPLIT_HERO",
        heading: "For Property Owners & Landlords",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Owner & Landlord Portal",
          heading: "List Your Property with Complete Privacy & Control",
          description:
            "Publish residential or commercial properties through our 9-step guided wizard, protect your personal phone number, and coordinate genuine buyer enquiries and site visits from your Owner Console.",
          primaryButtonLabel: "Post Property",
          primaryButtonHref: "/post-property",
          secondaryButtonLabel: "Owner Dashboard",
          secondaryButtonHref: "/dashboard/owner",
          imageUrl: "/images/categories/independent-villas.jpg",
          imageAlt: "Independent residential villa exterior",
          imagePosition: "right",
          badges: ["9-Step Wizard", "Contact Privacy", "Listing Analytics"],
        },
      },
      {
        key: "owners-features",
        type: "FEATURE_GRID",
        heading: "Everything You Need to Manage Your Property",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Guided 9-Step Posting Wizard",
              description: "Structured steps for category, locality, pricing, dynamic specs, amenities, and media with draft saving.",
            },
            {
              title: "Personal Contact Protection",
              description: "Your personal phone and private address are never exposed publicly; buyers reach you via your chosen channel.",
            },
            {
              title: "Moderation & Quality Feedback",
              description: "Clear status timeline showing Draft, Pending Moderation, Changes Requested, Active, Paused, Sold, or Rented.",
            },
            {
              title: "Qualified Listing Analytics",
              description: "Track daily views, unique visitors (excluding owner previews and bots), favourites, and enquiries.",
            },
            {
              title: "Simplified Owner Enquiry Inbox",
              description: "Review buyer messages, update status stages, set follow-up reminders, and confirm or reschedule site visits.",
            },
            {
              title: "Opt-In Public Owner Profile",
              description: "Keep your owner profile private by default or optionally publish a sanitized portfolio page.",
            },
          ],
        },
      },
      {
        key: "owners-cta",
        type: "CTA",
        heading: "Ready to Publish Your Property?",
        sortOrder: 2,
        isEnabled: true,
        assetId: null,
        payload: {
          description: "Create your listing draft in minutes and manage every enquiry from your Owner Console.",
          buttonLabel: "Post Property Now",
          buttonHref: "/post-property",
        },
      },
    ],
  },

  // 5. FOR BROKERS (/for-brokers)
  {
    slug: "for-brokers",
    title: "property25 for Real Estate Brokers & Agencies",
    summary:
      "Operate as an Independent Broker or scale a Multi-Agent Real Estate Agency with shared inventory, RBAC team invitations, and a Kanban Lead CRM.",
    seoTitle: "For Brokers & Real Estate Agencies | property25 CRM & Inventory",
    seoDescription:
      "Manage brokerage listings, invite agency team members, assign properties, and convert buyer leads with property25 Broker CRM.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "brokers-hero",
        type: "SPLIT_HERO",
        heading: "For Brokers & Real Estate Agencies",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Brokerage & Agency Workspace",
          heading: "Shared Inventory, Team Governance & Real Estate CRM",
          description:
            "Built for both Independent Brokers and Multi-Agent Agencies—manage portfolio listings, assign properties and leads across agents, track IST follow-up queues, and coordinate site visits.",
          primaryButtonLabel: "Register as Broker",
          primaryButtonHref: "/register",
          secondaryButtonLabel: "Open Broker Console",
          secondaryButtonHref: "/dashboard/broker",
          imageUrl: "/images/categories/commercial-offices.jpg",
          imageAlt: "Modern corporate brokerage workspace",
          imagePosition: "right",
          badges: ["Multi-Agent RBAC", "Kanban CRM", "Agent Analytics"],
        },
      },
      {
        key: "brokers-features",
        type: "FEATURE_GRID",
        heading: "Enterprise Brokerage Capabilities",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Dual Independent & Agency Modes",
              description: "Work solo as an Independent Broker or establish a verifiedBROKER_AGENCY organization with your team.",
            },
            {
              title: "Role-Based Team Invitations",
              description: "Invite Admins, Managers, Agents, and read-only Staff using single-use expiring HMAC-SHA256 links.",
            },
            {
              title: "Operational Property Assignments",
              description: "Assign agency listings to specific agents for enquiry routing without mutating legal ownership.",
            },
            {
              title: "Table & Kanban Lead Pipeline",
              description: "Filter leads by stage, priority (Hot/Warm/Cold), agent, city, and follow-up window; transition stages safely.",
            },
            {
              title: "Internal Notes & IST Follow-Ups",
              description: "Record private qualification notes and schedule UTC-persisted follow-ups formatted in Asia/Kolkata.",
            },
            {
              title: "Portfolio & Agent Conversion Analytics",
              description: "Measure property traffic alongside CRM funnel conversion rates and site visit completion metrics.",
            },
          ],
        },
      },
      {
        key: "brokers-cta",
        type: "CTA",
        heading: "Onboard Your Brokerage on property25",
        sortOrder: 2,
        isEnabled: true,
        assetId: null,
        payload: {
          description: "Register a Broker account to access shared inventory management and the Lead CRM pipeline.",
          buttonLabel: "Register as Broker",
          buttonHref: "/register",
        },
      },
    ],
  },

  // 6. FOR BUILDERS (/for-builders)
  {
    slug: "for-builders",
    title: "property25 for Builders & Real Estate Developers",
    summary:
      "Existing developer accounts can complete business verification, publish residential or commercial units with RERA disclosures, and receive buyer enquiries.",
    seoTitle: "For Builders & Developers | property25",
    seoDescription:
      "Learn how builders and real estate developers verify credentials, publish inventory, and receive buyer enquiries on property25.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "builders-hero",
        type: "SPLIT_HERO",
        heading: "For Builders & Developers",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Developer Accounts",
          heading: "Verified Developer Accounts & Structured Unit Inventory",
          description:
            "Publish residential, commercial, and plotted inventory with structured RERA disclosures, floor plans, and direct enquiry routing.",
          primaryButtonLabel: "Sign in to Builder Workspace",
          primaryButtonHref: "/login",
          secondaryButtonLabel: "Post Inventory",
          secondaryButtonHref: "/post-property",
          imageUrl: "/images/cities/gurugram.jpg",
          imageAlt: "Modern residential and commercial towers in Gurugram",
          imagePosition: "right",
          badges: ["Business Verification", "RERA Disclosures", "Direct Enquiries"],
        },
      },
      {
        key: "builders-features",
        type: "FEATURE_GRID",
        heading: "Currently Supported Builder Capabilities",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          items: [
            {
              title: "Corporate & RERA Verification",
              description: "Submit company registration, GSTIN, and RERA details for review by platform administrators.",
            },
            {
              title: "Structured Inventory Publishing",
              description: "Use the 9-step wizard (/post-property) to publish units with floor plans, brochures, and area breakdowns.",
            },
            {
              title: "Direct Buyer Enquiry Routing",
              description: "Receive buyer enquiries, callback requests, and site visit requests directly on your published units.",
            },
          ],
        },
      },
      {
        key: "builders-honesty-notice",
        type: "CALLOUT",
        heading: "Transparent Scope Notice",
        sortOrder: 2,
        isEnabled: true,
        assetId: null,
        payload: {
          tone: "info",
          badgeLabel: "Current Platform Scope",
          body: "property25 presents only live, implemented functionality. Dedicated multi-tower project microsite packages, tower-inventory matrices, and paid promotional tiers are not advertised or sold on this page.",
          buttonLabel: "Contact Partnership Desk",
          buttonHref: "/contact",
        },
      },
    ],
  },

  // 7. CAREERS (/careers)
  {
    slug: "careers",
    title: "Careers at property25",
    summary:
      "Learn about our engineering, product design, and marketplace operations culture at property25.",
    seoTitle: "Careers | property25",
    seoDescription:
      "Explore engineering, product, and real estate operations opportunities at property25.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "careers-hero",
        type: "SPLIT_HERO",
        heading: "Careers at property25",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          eyebrow: "Product & Engineering Culture",
          heading: "Building Trustworthy Real Estate Technology for India",
          description:
            "We focus on structured data engineering, accessible user interfaces, and privacy-first marketplace workflows.",
          primaryButtonLabel: "Contact Our Team",
          primaryButtonHref: "/contact",
          secondaryButtonLabel: "About property25",
          secondaryButtonHref: "/about",
          imageUrl: "/images/categories/coworking-spaces.jpg",
          imageAlt: "Modern collaborative workspace",
          imagePosition: "right",
          badges: ["Next.js & TypeScript", "PostgreSQL", "Product Design"],
        },
      },
      {
        key: "careers-openings-notice",
        type: "CALLOUT",
        heading: "Current Hiring Status",
        sortOrder: 1,
        isEnabled: true,
        assetId: null,
        payload: {
          tone: "info",
          badgeLabel: "No Fabricated Job Listings",
          body: "We do not publish placeholder or inactive job requisitions. When specific engineering, product, or operations roles open, verified role descriptions are published here by administration. You may share general partnership or career inquiries via our Contact page.",
          buttonLabel: "Submit General Inquiry",
          buttonHref: "/contact",
        },
      },
    ],
  },

  // 8. PRIVACY POLICY (/privacy-policy)
  {
    slug: "privacy-policy",
    title: "Privacy Policy — property25",
    summary:
      "Operational privacy policy draft describing how property25 collects, uses, masks, and protects account, listing, enquiry, and support data.",
    seoTitle: "Privacy Policy | property25",
    seoDescription:
      "Review how property25 handles account authentication, property listings, contact consent, enquiries, and privacy safeguards.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "privacy-legal-doc",
        type: "LEGAL_DOCUMENT",
        heading: "Privacy Policy & Data Protection Disclosures",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          documentVersion: "v1.0-draft",
          effectiveDate: "2026-11-18",
          lastUpdatedDate: "2026-11-18",
          reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
          reviewNotice:
            "LEGAL REVIEW NOTICE: This policy draft accurately reflects the implemented data handling behavior of the property25 software platform and requires formal review and sign-off by qualified legal counsel before commercial production deployment.",
          clauses: [
            {
              id: "clause-1",
              title: "1. Account & Authentication Data",
              body: "When you register or sign in on property25, we store your full name, email address, phone number (verified before property photos or exact location access), adaptive scrypt password hash, role assignments (Buyer, Tenant, Owner, Broker, Builder, Admin), and active session metadata (hashed session tokens, user-agent, and IP digest for security rate limiting).",
            },
            {
              id: "clause-2",
              title: "2. Property Listings & Contact Privacy Separation",
              body: "Public property cards and property detail pages display only public listing specifications, pricing, locality, and sanitized advertiser display names. Personal seller email addresses, personal phone numbers, and private street addresses (Property.privateAddress) are excluded from public queries. Business phone numbers are revealed only when the advertiser configures BUSINESS_PHONE preference and the viewer grants explicit contact consent (logged in ContactRevealLog).",
            },
            {
              id: "clause-3",
              title: "3. Enquiries, Site Visits & Explicit Consent Records",
              body: "When you submit a property enquiry, callback request, or site visit request, property25 records an immutable ContactConsentRecord capturing the consent version and text snapshot. Your enquiry details are routed only to the authorized listing owner, broker, or assigned agency team. Optional transactional WhatsApp updates are queued only if you explicitly opt in.",
            },
            {
              id: "clause-4",
              title: "4. Privacy-Safe Analytics & Calculators",
              body: "Property view deduplication hashes visitor identifiers with HMAC-SHA256 rather than storing raw IP addresses in analytics tables. Financial calculators (/resources/*) execute in your browser without storing personal income or loan figures.",
            },
            {
              id: "clause-5",
              title: "5. Support Tickets & Audit Logs",
              body: "Contact and support submissions (/contact, /support) are persisted as SupportTicket records so you and authorized support staff can track resolution. Privileged administrative actions (such as audited contact reveals) are recorded in immutable AuditLog entries.",
            },
          ],
        },
      },
    ],
  },

  // 9. TERMS & CONDITIONS (/terms-and-conditions)
  {
    slug: "terms-and-conditions",
    title: "Terms & Conditions — property25",
    summary:
      "Operational terms of use governing property browsing, account registration, property posting, brokerage CRM usage, and calculators on property25.",
    seoTitle: "Terms & Conditions | property25",
    seoDescription:
      "Platform terms and conditions governing the use of property25 discovery, posting, CRM, and calculator tools.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "terms-legal-doc",
        type: "LEGAL_DOCUMENT",
        heading: "Platform Terms & Conditions",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          documentVersion: "v1.0-draft",
          effectiveDate: "2026-11-18",
          lastUpdatedDate: "2026-11-18",
          reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
          reviewNotice:
            "LEGAL REVIEW NOTICE: This operational draft reflects current platform functionality and requires formal review by legal counsel prior to production release.",
          clauses: [
            {
              id: "terms-1",
              title: "1. Role of the Platform",
              body: "property25 is an online real estate information, property discovery, and workflow software platform. property25 is not a party to any sale, lease, mortgage, or brokerage contract between users.",
            },
            {
              id: "terms-2",
              title: "2. Advertiser Responsibilities & Accurate Disclosures",
              body: "Property Owners, Brokers, and Builders must provide truthful property descriptions, accurate area measurements, genuine photographs, and valid RERA registration details where applicable. Listings are subject to platform moderation.",
            },
            {
              id: "terms-3",
              title: "3. Acceptable Use of Enquiry & CRM Tools",
              body: "Users must not submit automated spam enquiries, scrape contact desks, or misuse buyer contact details obtained through the Owner or Broker CRM workspaces.",
            },
            {
              id: "terms-4",
              title: "4. Financial & Area Calculators Disclaimer",
              body: "Outputs from the EMI, Affordability, Area Converter, and Rental Yield calculators are illustrative mathematical estimates and do not constitute financial, lending, legal, or investment advice.",
            },
          ],
        },
      },
    ],
  },

  // 10. COOKIE POLICY (/cookie-policy)
  {
    slug: "cookie-policy",
    title: "Cookie & Session Policy — property25",
    summary:
      "How property25 uses strictly necessary HTTP-only authentication cookies and local UI preferences.",
    seoTitle: "Cookie Policy | property25",
    seoDescription:
      "Understand the authentication session cookies and local preferences used by property25.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "cookie-legal-doc",
        type: "LEGAL_DOCUMENT",
        heading: "Cookie & Session Storage Policy",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          documentVersion: "v1.0-draft",
          effectiveDate: "2026-11-18",
          lastUpdatedDate: "2026-11-18",
          reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
          reviewNotice:
            "LEGAL REVIEW NOTICE: Operational cookie disclosure draft aligned with implemented session management; requires legal review before production deployment.",
          clauses: [
            {
              id: "cookie-1",
              title: "1. Essential Authentication Session Cookie",
              body: "property25 sets an HTTP-only, SameSite=Lax session cookie (bhumisetu_session) when you sign in so the server can authenticate your requests and enforce role-based access control. You can revoke active sessions anytime at /dashboard/sessions.",
            },
            {
              id: "cookie-2",
              title: "2. Functional Preferences",
              body: "Search intent, city selection, and pagination preferences are maintained primarily in explicit URL query parameters so links remain shareable without invasive cross-site tracking cookies.",
            },
          ],
        },
      },
    ],
  },

  // 11. DISCLAIMER (/disclaimer)
  {
    slug: "disclaimer",
    title: "Platform & Financial Tools Disclaimer — property25",
    summary:
      "Important disclaimers regarding property listings, RERA verification, editorial guides, and financial/area calculators.",
    seoTitle: "Disclaimer | property25",
    seoDescription:
      "Read important disclaimers regarding property listings, independent due diligence, and calculator estimates on property25.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "disclaimer-legal-doc",
        type: "LEGAL_DOCUMENT",
        heading: "Marketplace, Editorial & Calculator Disclaimer",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          documentVersion: "v1.0-draft",
          effectiveDate: "2026-11-18",
          lastUpdatedDate: "2026-11-18",
          reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
          reviewNotice:
            "LEGAL REVIEW NOTICE: Operational disclaimer draft requiring formal legal counsel sign-off prior to production launch.",
          clauses: [
            {
              id: "disc-1",
              title: "1. Independent Verification of Property Records",
              body: "While property25 enforces structured fields and moderation workflows, listing data is supplied by property owners, brokers, and builders. Buyers and tenants must independently verify title deeds, RERA registration records, approvals, and physical measurements prior to any transaction.",
            },
            {
              id: "disc-2",
              title: "2. Calculators & Regional Land Units",
              body: "EMI, Affordability, and Rental Yield calculators provide illustrative estimates only and do not represent loan approvals or guaranteed investment returns. Regional land unit conversions (such as Bigha, Guntha, Ground, and Cent) vary by state and revenue district; always verify official local Tehsil land records.",
            },
          ],
        },
      },
    ],
  },

  // 12. LISTING POLICY (/listing-policy)
  {
    slug: "listing-policy",
    title: "Property Listing & Moderation Policy — property25",
    summary:
      "Quality, accuracy, media authenticity, and fair-housing standards required for all property listings published on property25.",
    seoTitle: "Listing & Moderation Policy | property25",
    seoDescription:
      "Standards for posting residential, commercial, PG, and plot listings on property25.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "listing-policy-doc",
        type: "LEGAL_DOCUMENT",
        heading: "Property Listing Quality & Moderation Standards",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          documentVersion: "v1.0-draft",
          effectiveDate: "2026-11-18",
          lastUpdatedDate: "2026-11-18",
          reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
          reviewNotice:
            "LEGAL REVIEW NOTICE: Operational listing policy draft aligned with property25 moderation workflows; requires legal review before production deployment.",
          clauses: [
            {
              id: "lp-1",
              title: "1. Authentic Inventory & Authorized Representation",
              body: "Only genuine properties with authorized owner, broker, or builder representation may be submitted. Duplicate, misleading, or unavailable listings are rejected or suspended by platform moderators.",
            },
            {
              id: "lp-2",
              title: "2. Media & Document Standards",
              body: "Uploaded photographs, floor plans, videos, and brochures must accurately depict the listed property, pass server-side file-signature validation, and must not contain watermarks of unauthorized third parties or embeddedpersonal contact overlays.",
            },
            {
              id: "lp-3",
              title: "3. Reporting Inaccurate Listings",
              body: "Home seekers can report inaccurate pricing, unavailable properties, or policy violations via /report-listing or /contact, generating a tracked support ticket for moderation review.",
            },
          ],
        },
      },
    ],
  },

  // 13. GRIEVANCE REDRESSAL (/grievance-redressal)
  {
    slug: "grievance-redressal",
    title: "Support & Grievance Redressal Mechanism — property25",
    summary:
      "How to submit and escalate platform support tickets, listing complaints, and privacy requests on property25.",
    seoTitle: "Grievance Redressal & Support Policy | property25",
    seoDescription:
      "Learn how property25 tracks and resolves user support tickets and listing grievances.",
    canonicalUrl: null,
    noIndex: false,
    sections: [
      {
        key: "grievance-legal-doc",
        type: "LEGAL_DOCUMENT",
        heading: "Support & Grievance Redressal Mechanism",
        sortOrder: 0,
        isEnabled: true,
        assetId: null,
        payload: {
          documentVersion: "v1.0-draft",
          effectiveDate: "2026-11-18",
          lastUpdatedDate: "2026-11-18",
          reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
          reviewNotice:
            "LEGAL REVIEW NOTICE: No fictional grievance officer names, phone numbers, or registered office addresses are invented in this draft. Approved corporate officer details must be inserted by business/legal administration prior to production publication.",
          clauses: [
            {
              id: "gr-1",
              title: "1. Submitting a Tracked Grievance or Support Ticket",
              body: "Users can submit complaints regarding inaccurate listings, account access, privacy requests, or technical issues through /contact, /support, or /report-listing. Every submission is persisted in PostgreSQL with a unique ticket reference (e.g., BHM-SUP-...).",
            },
            {
              id: "gr-2",
              title: "2. Ticket Tracking & Resolution Workflow",
              body: "Authenticated users can monitor ticket status (OPEN, IN_PROGRESS, WAITING_FOR_CUSTOMER, RESOLVED, CLOSED) and exchange replies with authorized support staff at /dashboard/support.",
            },
          ],
        },
      },
    ],
  },
] as const;

export const SEED_CMS_REDIRECTS: readonly {
  sourcePath: string;
  destinationPath: string;
  statusCode: 307 | 308;
  reason: string;
}[] = [
  {
    sourcePath: "/about-us",
    destinationPath: "/about",
    statusCode: 308,
    reason: "Canonical corporate About route",
  },
  {
    sourcePath: "/contact-us",
    destinationPath: "/contact",
    statusCode: 308,
    reason: "Canonical Contact & Support route",
  },
  {
    sourcePath: "/terms",
    destinationPath: "/terms-and-conditions",
    statusCode: 308,
    reason: "Canonical Terms & Conditions route",
  },
  {
    sourcePath: "/privacy",
    destinationPath: "/privacy-policy",
    statusCode: 308,
    reason: "Canonical Privacy Policy route",
  },
  {
    sourcePath: "/emi-calculator",
    destinationPath: "/resources/emi-calculator",
    statusCode: 308,
    reason: "Canonical Resources EMI Calculator route",
  },
] as const;
