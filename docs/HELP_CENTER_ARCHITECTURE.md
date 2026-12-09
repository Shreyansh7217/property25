# Help Center & Shared FAQ Architecture

## 1. Help & Knowledge Center (`/help` & `/help/[slug]`)
- `HelpCenterLandingView` provides instant keyword search across all published `HELP` articles, category cards with live article counts, featured help articles, common FAQs, and escalation links to `/support` and `/report-listing`.
- `EditorialArticleDetailView` renders individual help guides with a "Was this guide helpful?" feedback widget (`POST /api/website/help-feedback` -> `recordHelpArticleFeedback`), incrementing `helpfulCount` / `notHelpfulCount` in PostgreSQL.

## 2. Shared FAQ Engine (`/faq`, `FaqCategory`, `FaqItem`)
- `FaqCategory` and `FaqItem` provide a centralized FAQ database across 9 marketplace domains (`General Platform`, `Property Search`, `Buyer & Tenant`, `Owner & Landlord`, `Broker & Agency`, `Enquiries & Visits`, `Account & Security`, `Calculators & Tools`, `Privacy & Policies`).
- Each `FaqItem` carries `pageScopes` (e.g. `["faq", "help", "for-buyers"]`) so FAQs can be filtered by category, keyword, or page context via `getPublicFaqs()`.
