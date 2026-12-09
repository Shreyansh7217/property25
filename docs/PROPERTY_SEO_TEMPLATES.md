# Dynamic Property, Category & Location SEO Templates (Super Prompt 18)

## 1. Supported Validated Variables
Defined in `ALLOWED_SEO_TEMPLATE_VARIABLES` (`src/validations/seo.ts`):
- `{{pageTitle}}`, `{{siteName}}`, `{{propertyType}}`, `{{categoryName}}`, `{{purpose}}`, `{{bhkLabel}}`, `{{locality}}`, `{{city}}`, `{{state}}`, `{{location}}`, `{{price}}`, `{{referenceCode}}`

## 2. Default Templates
- **Property Title**: `{{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} | BhumiSetu`
  - Example Output: `3 BHK Apartment for Sale in Golf Course Road, Gurugram | BhumiSetu`
- **Property Description**: `Explore this {{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} priced at {{price}}. Verified specifications, photos, and locality details on BhumiSetu.`
- **City Title**: `Properties for Sale & Rent in {{city}} | BhumiSetu`
- **Category Title**: `{{categoryName}} for {{purpose}} in {{location}} | BhumiSetu`

## 3. Privacy & Non-Active Listing Rules
- `privateAddress` is never exposed in titles, descriptions, or JSON-LD.
- Draft, pending, rejected, paused, or preview-mode (`?preview=true`) properties strictly emit `robots: { index: false, follow: false }` and are excluded from public sitemaps.
