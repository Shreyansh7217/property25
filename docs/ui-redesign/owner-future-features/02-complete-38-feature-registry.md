# 02 — Complete 38-Feature Owner Registry Reference

**Authoritative Source:** `src/lib/owner/owner-feature-registry.ts` (`OWNER_FUTURE_FEATURE_REGISTRY`)  
**Exported Helpers:** `getOwnerFutureFeatureById`, `getOwnerFutureCategoryMeta`, `getOwnerFutureFeaturesByCategory`, `getOwnerLockedNavigationFeatures`, `getOwnerFeaturesByStatus`, `isOwnerFeatureAvailable`, `isOwnerFeatureComingSoon`, `isOwnerFeaturePartial`, `canRoleDiscoverOwnerFutureFeature`, `getOwnerFutureFeatureCounts`.

| # | Stable ID | Feature Name | Sidebar Short Label | Category | Icon | Status | Related Live Route |
| ---: | --- | --- | --- | --- | --- | --- | --- |
| 01 | `ai-property-valuation` | AI Property Valuation | AI Property Valuation | `ai-intelligence` | `Scale` | `coming-soon` | `/dashboard/owner/tools` |
| 02 | `ai-listing-description` | AI Listing Description | AI Listing Description | `ai-intelligence` | `FilePenLine` | `coming-soon` | `/dashboard/owner/properties` |
| 03 | `ai-photo-enhancement` | AI Photo Enhancement | AI Photo Enhancement | `ai-intelligence` | `ImagePlus` | `coming-soon` | `/dashboard/owner/properties` |
| 04 | `smart-pricing-recommendations` | Smart Pricing Recommendations | Smart Pricing | `ai-intelligence` | `BadgeIndianRupee` | `coming-soon` | `/dashboard/owner/analytics` |
| 05 | `local-market-intelligence` | Local Market Intelligence | Local Market Insights | `ai-intelligence` | `MapPinned` | `coming-soon` | `/dashboard/owner/analytics` |
| 06 | `comparable-property-analysis` | Comparable Property Analysis | Comparable Properties | `ai-intelligence` | `GitCompareArrows` | `coming-soon` | `/dashboard/owner/analytics` |
| 07 | `tenant-management` | Tenant Management | Tenant Management | `rental-management` | `Users` | `coming-soon` | — |
| 08 | `online-rent-collection` | Online Rent Collection | Online Rent Collection | `rental-management` | `Wallet` | `coming-soon` | — |
| 09 | `rental-income-tracker` | Rental Income Tracker | Rental Income Tracker | `rental-management` | `TrendingUp` | `coming-soon` | `/dashboard/owner/tools` |
| 10 | `rent-reminders` | Rent Reminders | Rent Reminders | `rental-management` | `BellRing` | `coming-soon` | — |
| 11 | `rental-agreement-generator` | Rental Agreement Generator | Rental Agreements | `rental-management` | `FileSignature` | `coming-soon` | — |
| 12 | `tenant-verification` | Tenant Verification | Tenant Verification | `rental-management` | `ShieldCheck` | `coming-soon` | — |
| 13 | `security-deposit-management` | Security Deposit Management | Security Deposits | `rental-management` | `Vault` | `coming-soon` | — |
| 14 | `maintenance-management` | Maintenance Management | Maintenance Requests | `property-operations` | `Wrench` | `coming-soon` | — |
| 15 | `property-expense-tracker` | Property Expense Tracker | Expense Tracker | `property-operations` | `Receipt` | `coming-soon` | — |
| 16 | `property-tax-reminders` | Property Tax Reminders | Property Tax Reminders | `property-operations` | `CalendarClock` | `coming-soon` | — |
| 17 | `property-inspections` | Property Inspections | Property Inspections | `property-operations` | `ClipboardCheck` | `coming-soon` | — |
| 18 | `service-provider-marketplace` | Service Provider Marketplace | Service Providers | `property-operations` | `HardHat` | `coming-soon` | — |
| 19 | `maintenance-history` | Maintenance History | Maintenance History | `property-operations` | `History` | `coming-soon` | — |
| 20 | `property-document-vault` | Property Document Vault | Document Vault | `documents-marketing` | `FolderLock` | `coming-soon` | — |
| 21 | `digital-document-signing` | Digital Document Signing | Digital Signing | `documents-marketing` | `PenTool` | `coming-soon` | — |
| 22 | `professional-brochure-generator` | Professional Brochure Generator | Brochure Generator | `documents-marketing` | `BookOpen` | `coming-soon` | `/dashboard/owner/properties` |
| 23 | `360-virtual-tours` | 360 Degree Virtual Tours | 360° Virtual Tours | `documents-marketing` | `Orbit` | `coming-soon` | `/dashboard/owner/properties` |
| 24 | `property-sharing-microsite` | Property Sharing Microsite | Sharing Microsite | `documents-marketing` | `Globe` | `partial` | `/dashboard/owner/properties` (Live link) |
| 25 | `social-media-marketing-studio` | Social Media Marketing Studio | Social Media Studio | `documents-marketing` | `Share2` | `coming-soon` | — |
| 26 | `ai-enquiry-assistant` | AI Enquiry Assistant | AI Enquiry Assistant | `communication-automation` | `MessageSquareText` | `coming-soon` | `/dashboard/owner/enquiries` |
| 27 | `automated-voice-calling-agent` | Automated Voice Calling Agent | Voice Calling Agent | `communication-automation` | `PhoneCall` | `coming-soon` | — |
| 28 | `whatsapp-business-automation` | WhatsApp Business Automation | WhatsApp Automation | `communication-automation` | `MessageCircle` | `partial` | `/dashboard/owner/enquiries` (Live link) |
| 29 | `unified-communication-inbox` | Unified Communication Inbox | Unified Inbox | `communication-automation` | `Inbox` | `partial` | `/dashboard/owner/enquiries` (Live link) |
| 30 | `automated-follow-ups` | Automated Follow-ups | Automated Follow-ups | `communication-automation` | `Repeat` | `coming-soon` | `/dashboard/owner/enquiries` |
| 31 | `online-appointment-booking` | Online Appointment Booking | Appointment Booking | `communication-automation` | `CalendarCheck` | `partial` | `/dashboard/owner/enquiries?tab=visits` (Live link) |
| 32 | `calendar-synchronization` | Calendar Synchronization | Calendar Sync | `communication-automation` | `CalendarSync` | `coming-soon` | `/dashboard/owner/enquiries?tab=visits` |
| 33 | `property-portfolio-tracker` | Property Portfolio Tracker | Portfolio Tracker | `portfolio-finance` | `Briefcase` | `partial` | `/dashboard/owner/analytics` (Live link) |
| 34 | `advanced-investment-analytics` | Advanced Investment Analytics | Investment Analytics | `portfolio-finance` | `LineChart` | `coming-soon` | `/dashboard/owner/analytics` |
| 35 | `property-roi-calculator` | Property ROI Calculator | Property ROI Calculator | `portfolio-finance` | `Calculator` | `partial` | `/dashboard/owner/tools` (Live link) |
| 36 | `property-loan-management` | Property Loan Management | Loan Management | `portfolio-finance` | `Landmark` | `coming-soon` | `/dashboard/owner/tools` |
| 37 | `financial-reports` | Financial Reports | Financial Reports | `portfolio-finance` | `FileSpreadsheet` | `partial` | `/dashboard/owner/payments` (Live link) |
| 38 | `multi-property-management` | Multi-Property Management | Multi-Property Ops | `portfolio-finance` | `Layers` | `partial` | `/dashboard/owner/properties` (Live link) |
