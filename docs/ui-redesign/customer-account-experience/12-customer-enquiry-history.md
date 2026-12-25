# 12 — Customer Enquiry History & Site Visits (Phase 28)

## Files Upgraded

- `src/components/buyer/buyer-enquiries-view.tsx` (`BuyerEnquiriesView`)
- `src/app/dashboard/buyer/enquiries/page.tsx` (passes live `unreadNotifications` count alongside `listBuyerEnquiriesAndVisits` and CMS config)

## Key UX & Privacy Improvements

1. **Property-Centric Enquiry Cards:**
   - Displays `112×80px` desktop (`80×64px` mobile) property cover thumbnails (`coverImageUrl`, with clean `Building2` architectural fallback when unavailable), live property title link (non-clickable text when listing is no longer live), locality/city, formatted Indian price (`/mo` / `/bed/mo` suffixes for rentals), and advertiser display name.
   - Removes raw internal reference/CRM clutter from the primary scan line and strictly excludes internal broker notes or private contact info.
2. **Purpose & Status Filters:**
   - Purpose tabs: `All`, `Buy`, `Rent & PG`.
   - Status filter pills: `All statuses`, `Submitted`, `Advertiser responded`, `Site visits`.
   - Preserves CMS honesty helper banner explaining that statuses reflect genuine advertiser updates and site visits become confirmed only after advertiser approval.
3. **Customer-Safe Enquiry Details Dialog (`Details` button):**
   - Opens an accessible Radix `Dialog` showing buyer-safe status & intent badges, property summary, IST submission timestamp, full submitted message, advertiser name, preferred contact method & callback window, advertiser update timestamp, site visit count, and `View Property` CTA (when live).
4. **Site Visit & Callback Request Handling:**
   - Renders every associated `SiteVisit` request with truthful semantic badges (`Requested (Awaiting Confirmation)`, `Confirmed Visit`, `Reschedule Proposed`, `Visit Completed`, `CANCELLED` / `DECLINED` / `NO SHOW`) and IST timestamps (`Asia/Kolkata`).
   - Preserves inline `Cancel Visit` flow (`PATCH /api/buyer/site-visits/[visitId]`) with required cancellation reason validation and clean state update.
   - Displays callback preferences (`preferredContactMethod`, `preferredCallbackTime`) honestly without fabricated response-time promises.
5. **Visual Polish (Pass 2):**
   - Fixed mobile `PhoneCall` icon alignment (`flex items-start gap-1.5`) and added `suppressHydrationWarning` on formatted IST timestamps.
