# Phase 05 — Media verification

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Case | What the card shows | Checked |
|---|---|---|
| Listing with photos, visitor signed in with a phone number | the photos, sized for the card | yes |
| Same listing, signed out | drawing, photo count, "Sign in to view" | yes |
| Same listing, signed in without a phone | drawing, "Add your mobile number to view" | yes |
| No photos | drawing, "No photos added yet" | yes |
| Photo fails to load | drawing | yes |
| Stock photo stored on a listing | labelled "Representative image" | yes |

The eight drawings in `public/images/illustrations/` (5–12 KB each) are original artwork for this project. They are drawings on purpose, so nobody takes them for the actual property.

**Photo bytes stay private.** `/api/property-media/[id]` checks the visitor before sending the original or a resized copy.

Not verified: photos in the live database.
