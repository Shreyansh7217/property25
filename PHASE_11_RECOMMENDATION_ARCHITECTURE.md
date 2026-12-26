# Phase 11 — Recommendation architecture

For developers. [saved-interest.ts](src/lib/properties/saved-interest.ts) holds the whole rule:

1. Count the purpose, type and city of the saved listings.
2. Take the most common of each.
3. Show the newest published listings that match, without those already saved.

The page states the reason ("because you saved a listing like this") and has a "Hide suggestions" button, remembered in that browser. No profile is built, nothing is sent to third parties, and paid listings get no priority.
