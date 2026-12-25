# 03 — Competitor Customer Account Research (Phase 28)

## Benchmark Platforms Analyzed

Evaluated customer account, saved property, wishlist, saved search, enquiry tracking, and notification inbox UX patterns across **Airbnb**, **Zillow**, **Rightmove**, **Housing.com**, **Property Finder**, **99acres**, **Linear**, and **GitHub** via documented UX patterns and public interfaces (no unauthorized logins or test enquiries submitted to external portals).

## Adopted Patterns Translated Into Property25

| Area | Benchmark Leaders | Property25 Production Adoption |
| --- | --- | --- |
| **Personal Account Calmness** | Airbnb, Linear | Concise `Welcome back, [First Name]` heading, 4 compact real-count summary tiles (`Saved properties`, `Saved searches`, `Property enquiries`, `Unread notifications`), reused `AccountProfileSummary`, and clean progressive sections—zero SaaS growth charts |
| **Photography-First Shortlist** | Zillow, Rightmove, Housing.com | Reused production `PropertyCard` across both Overview preview and `/dashboard/buyer/saved-properties` with category-accurate specs (no BHK shown on commercial offices), purpose/category/city filters, price sorting, Grid/List toggle, and short Undo bar after removal |
| **Unavailable Listing Grace** | Rightmove, Zillow | Publication-safe `Unavailable Shortlisted Listings` section clearly explaining off-market status, hiding private details, disabling active enquiry buttons, and offering `Explore similar properties` + `Remove` |
| **Readable Saved Searches** | Zillow, Property Finder, 99acres | Parses `serializedQuery` into crisp filter chips (`Buy`, `Whitefield, Bengaluru`, `3 BHK`, `₹1.2 Cr – ₹2.5 Cr`) + clear alert badge (`Daily digest`, `Weekly digest`, `Instant alerts`, `Alerts off`) + inline rename/cadence editor |
| **Transparent Enquiry & Visit Tracking** | Airbnb, Housing.com | Property thumbnail + buyer-safe status badge + IST timestamp + inline submitted message + site visit confirmation/cancellation + customer-safe `Details` dialog (never leaking internal broker CRM notes) |
| **Actionable Notification Inbox & Sync** | Linear, GitHub | Chronological grouping (`Today`, `Yesterday`, `This week`, `Earlier`), dual unread indicator (Burgundy dot + `"Unread"` pill + subtle tint), Read/Unread/Archive triage, safe destination URL validation, and instant unread count sync between Notification Center and Header Bell |
