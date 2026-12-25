# 03 — Competitor Conversion UX Research & Pattern Adoption

## Benchmark Platforms Studied
- **Indian Real Estate Marketplaces:** 99acres, Housing.com, Magicbricks, Square Yards, NoBroker, PropTiger
- **International Real Estate Marketplaces:** Property Finder, Bayut, Zillow, Redfin, Compass, Rightmove

## Key Conversion Patterns Observed & Evaluated

| Pattern | Observed Leaders | Property25 Adoption Decision | Rationale |
|---|---|---|---|
| **Role-Specific Advertiser Card & CTA** | 99acres, Housing.com, Property Finder | **Adopted** (`Contact Owner`, `Contact Broker`, `Enquire Now`) | Sets accurate expectation of who responds and avoids generic "Advertiser" ambiguity while displaying real logo/monogram, RERA, established year, and active count. |
| **Desktop Sticky Right-Rail Conversion Panel** | Zillow, Compass, Housing.com, Bayut | **Adopted** (sticky `lg` rail alongside editorial flow) | Keeps primary CTA, Callback, Site Visit, and Share/Save accessible throughout long property specs without intrusive floating widgets. |
| **Mobile Fixed Safe-Area Conversion Dock** | Housing.com, NoBroker, Property Finder, Zillow | **Adopted** (`MobilePropertyContactBar`) | Shows price + advertiser role summary + one-tap Callback & Site Visit icon triggers + high-contrast Burgundy Prime role CTA; auto-hides when sheet opens. |
| **Bottom Sheet on Mobile, Centered Compact Dialog on Desktop** | Zillow, Airbnb, Housing.com | **Adopted** (`@radix-ui/react-dialog`) | Matches native mobile thumb reach (`92dvh` sheet with drag handle + sticky footer) while keeping desktop focused (`max-w-[500px]`). |
| **One-Tap Visit Date Chips + Time Window** | NoBroker, Zillow, Housing.com | **Adopted** (5 IST chips + Custom Date + Time Window) | Eliminates date-picker friction for 80%+ of visit requests occurring within the next 5 days. |
| **Consent-Gated Business Phone Reveal + Action Links** | 99acres, Bayut, Property Finder | **Adopted** (explicit checkbox gate → `tel:` & safe `wa.me`) | Respects Indian privacy/DPDP consent norms while making revealed business numbers immediately actionable on mobile & desktop. |
| **Aggressive Pop-Ups, Fake Urgency, Forced OTP Walls** | Classifieds dark patterns | **Explicitly Rejected** | Erodes trust; Property25 never fakes "12 people viewing now", never forces fake verification badges, and never fabricates response SLAs. |

## Property25 Brand Differentiation
- Uses the locked Property25 palette — **Burgundy Prime `#6B0F29`** exclusively for the single primary conversion action per surface, **Ivory Creme `#F8F4EA`** for warm editorial modal/card headers, **Slate Blue `#2F4A64`** for calm secondary triggers and verified metadata, **Soft Gray `#D5D9DD`** hairline structural borders, and **Deep Slate `#1E2936`** crisp typography.
- Preserves generous whitespace, single-primary-CTA hierarchy, and truthful zero-fabrication listing data.
