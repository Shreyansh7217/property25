# 03 — Competitor Location Discovery Research (Prompt 20)

## Benchmark Marketplaces Studied
Conducted live web intelligence research covering Indian marketplaces (**99acres, Housing.com, Magicbricks, Square Yards, NoBroker, PropTiger, Makaan**) and international leaders (**Zillow, Redfin, Realtor.com, Property Finder, Bayut, Rightmove, Compass, Airbnb**).

> **Access Disclosure:** Live third-party portal frontends deploy aggressive bot challenges/WAF walls in headless environments; research synthesized publicly indexed UX architecture patterns without bypassing anti-bot controls, and no competitor screenshots are used as implementation evidence.

## Key Geographic UX Patterns Evaluated & Adopted

| Pattern | Benchmark Leaders | Property25 Decision (Concept C — Signature Property25) |
|---|---|---|
| **Search-First Directory Entry** | 99acres, Housing.com, Zillow | **Adopted:** Unified City & Locality autocomplete placed immediately below the concise directory title (above secondary buttons on mobile). |
| **Grouped Entity Autocomplete + Disambiguation** | Property Finder, Bayut, 99acres | **Adopted:** Explicit `CITY` / `LOCALITY` / `REGION` badges, `District · State` parent subtitles for homonyms (`Aurangabad`, `Akbarpur`), alias cues, and accessible `<mark>` text highlight. |
| **Balanced Featured City Grid (4:3)** | Airbnb, Housing.com, Compass | **Adopted:** Replaced oversized 2-column tourism banners with a crisp 4-column desktop / 2-column mobile `4:3` architectural grid prioritizing real live inventory + verified local city photography, and clean typographic cards when no photo exists. |
| **Scalable State-Wise Browsing + Mobile Sheet** | 99acres, Zillow, Realtor.com | **Adopted:** Sticky 272px desktop sidebar grouped into `States (28)` and `Union Territories (8)` + `All / A–Z` index + paginated text-led grid (`48/page`); mobile uses a searchable bottom sheet (`MobileStateSelector`) instead of an unusable 36-pill horizontal strip. |
| **Compact City Hero + Scoped Quick Search** | Housing.com, Square Yards, Zillow | **Adopted:** Compact editorial header paired with a framed `16:9` local city photograph (only when authorized photo exists) + embedded `CityQuickSearch` preserving city across Buy/Rent/Commercial/Plots/PG/Projects switches. |
| **Truthful Asking-Price Snapshot vs. Fake Trends** | 99acres, Magicbricks, Bayut | **Adopted (Strictly Truthful):** Displays observed active asking range & median ₹/sq.ft **only** when real listings exist with explicit asking-price disclaimer; completely omitted on zero-inventory cities. |
| **Forced OTP Walls, Fake Popularity, Fake Distances** | Classifieds dark patterns | **Rejected:** Zero fake trend badges, zero fabricated transit distances, zero state-peers mislabeled as "nearby" (labeled accurately `"Other Cities in <State>"`). |
