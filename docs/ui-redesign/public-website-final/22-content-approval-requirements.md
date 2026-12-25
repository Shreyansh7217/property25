# 22 — Public Website Content & Legal Approval Register

In strict compliance with Property25's zero-fabrication policy, the following business, operational, and legal items are **intentionally omitted or clearly flagged as draft** until explicitly provided and approved by the Property25 business owner and qualified legal counsel.

## 1. Missing Business-Owner-Approved Company Information

| Item | Affected Surface(s) | Current Production Handling | Required Owner Action |
| --- | --- | --- | --- |
| **Official Customer Support Email** | Global Footer (`SiteFooter`), Contact Us (`/contact`) | Rendered dynamically only when CMS `contactEmail` is set; safely omitted when blank | Approve & configure official support mailbox (e.g., `support@property25.in`) in Admin Website Settings |
| **Official Support Phone / Helpline** | Global Footer, Contact Us | Rendered dynamically only when CMS `contactPhone` is set; safely omitted when blank | Approve official support phone number (or confirm digital ticket-only support) |
| **Registered Corporate / Office Address** | About Us (`/about`), Contact Us, Grievance Redressal | Omitted; zero fabricated addresses shown | Supply official corporate registered address for statutory/IT-Act grievance disclosure |
| **Official Business / Support Hours** | Contact Us | Omitted; zero fabricated SLA timers shown | Approve working days/IST hours and realistic ticket turnaround SLA |
| **Official Social Media Profiles** | Global Footer | Intentionally omitted (`0` dead `#` or placeholder social links rendered) | Provide verified official LinkedIn, Instagram, YouTube, X, or Facebook URLs once live |
| **Company Founding Story, Legal Entity Name, CIN & Leadership Profiles** | About Us (`/about`) | Explicit `Team & Corporate Governance Disclosure` states no fictional founder bios or headcount stats are shown | Supply approved legal entity name (Pvt Ltd / LLP), incorporation year, and real leadership bios if desired |
| **Grievance Officer Name & Statutory Details** | `/grievance-redressal` | Draft placeholder notice maintained | Designate named Grievance Officer per Indian IT (Intermediary Guidelines) Rules |

## 2. Legal Documents Requiring Qualified Legal Counsel Sign-Off

All 6 public legal routes retain their explicit `Operational Policy Draft — Pending Formal Legal Review` (`v1.0-draft`) banner until approved by legal counsel:
1. `/privacy-policy` (including DPDP Act 2023 alignment & the 5-paragraph supplemental notice)
2. `/terms-and-conditions`
3. `/cookie-policy`
4. `/disclaimer` (RERA intermediary & calculator disclaimer review)
5. `/listing-policy` (listing moderation, renewal & refund/pricing terms for Owner ₹99 and Broker ₹25×min 5 plans)
6. `/grievance-redressal`

## 3. Production Environment Configuration Required Before Commercial Launch

- Set `NEXT_PUBLIC_APP_URL` to the final production HTTPS domain so all `<link rel="canonical">`, `robots.txt`, `sitemap.xml`, and `JSON-LD` URLs resolve to the live domain instead of `http://localhost:3000`.
- Verify live Razorpay production credentials, SMS/OTP gateway keys, and cloud media storage credentials prior to public marketing launch.
