# 07 — Feature-Specific Coming Soon & Partial Capability Content

> Every one of the **174 registered modules** carries a unique, domain-specific description and **3 concrete planned capabilities** (zero generic boilerplate copy, zero fabricated release dates, zero fake waitlists).
> Supporting availability notice displayed in every dialog:
> `"This module is part of the planned Property25 platform expansion and is not available yet."`

Total modules wired to the single reusable `AdminComingSoonDialog`: **126** (**25** `PARTIAL` + **101** `COMING_SOON`).

## 03 · Property Management (3)

### Reported Properties (`COMING_SOON`)
- **ID:** `core-reported-properties`
- **Description:** A planned moderation queue for reviewing user-flagged listings, misleading pricing reports, and availability takedowns.
- **Planned Capabilities:**
  - Categorized listing abuse reports
  - Evidence and reporter context review
  - Audited takedown and resolution workflow

### Featured Properties (`PARTIAL`)
- **ID:** `core-featured-properties`
- **Description:** Curated editorial featuring and future paid spotlight placement controls across homepage and search discovery slots.
- **Available Today:** Administrators can filter and manage editorial featured flags inside Property Management; scheduled paid featured slot campaigns are planned. (`/admin/properties?featured=true`)
- **Planned Capabilities:**
  - Scheduled homepage and city featured slots
  - Rotation caps and expiry tracking
  - Editorial vs. sponsored placement separation

### Amenities Management (`PARTIAL`)
- **ID:** `core-amenities-management`
- **Description:** Standardized property and project amenities library controlling selectable filters, icons, and category eligibility.
- **Available Today:** Dynamic property field schemas are operational under Field Configurations; a standalone amenities catalog manager with icon governance is planned. (`/admin/properties/field-configurations`)
- **Planned Capabilities:**
  - Categorized residential and commercial amenity catalog
  - Icon and search filter mapping
  - Category-specific amenity eligibility rules

## 04 · Lead and Enquiry Management (3)

### Broker Lead Allocation (`PARTIAL`)
- **ID:** `core-broker-lead-allocation`
- **Description:** A planned administrative allocation workspace for governing captured lead eligibility and broker assignment rules.
- **Available Today:** Captured potential user leads can already be inspected under Potential User Leads; configurable broker lead allocation workflows are planned. (`/admin/leads/captured`)
- **Planned Capabilities:**
  - Locality and category broker eligibility matching
  - Fairness caps and allocation history logs
  - Consent-verified assignment controls

### Lead Purchase History (`PARTIAL`)
- **ID:** `core-lead-purchase-history`
- **Description:** A planned audit ledger tracking broker commercial lead acquisitions, payment references, and dispute adjustments.
- **Available Today:** Listing batch and renewal payment orders are recorded in Payments; dedicated per-lead commercial purchase ledgers are planned. (`/admin/payments`)
- **Planned Capabilities:**
  - Broker lead purchase ledger with order IDs
  - Credit and dispute reconciliation history
  - Verified consent attribution records

### Lead Reports (`PARTIAL`)
- **ID:** `core-lead-reports`
- **Description:** A planned reporting workspace summarizing inbound enquiry volume, response speed, and city-level demand trends.
- **Available Today:** Captured and early-access lead lists are operational today; aggregated multi-period lead performance reports are planned. (`/admin/leads/early-access`)
- **Planned Capabilities:**
  - City and category enquiry trend breakdowns
  - Response time and follow-up compliance reports
  - Authorized non-PII summary exports

## 05 · Projects and Developers (2)

### Project Approvals (`PARTIAL`)
- **ID:** `core-project-approvals`
- **Description:** A planned multi-stage project moderation queue for verifying RERA numbers, floor plans, and builder disclosures.
- **Available Today:** Project publishing and editing are live under All Projects; a dedicated RERA compliance project approval queue is planned. (`/admin/projects`)
- **Planned Capabilities:**
  - Dedicated submitted project approval queue
  - RERA and floor-plan completeness checklist
  - Structured revision request logs

### Project Categories (`PARTIAL`)
- **ID:** `core-project-categories`
- **Description:** A planned taxonomy manager for residential townships, commercial parks, plotted developments, and mixed-use projects.
- **Available Today:** Shared property taxonomy management is live under Property Categories; dedicated project-type classification templates are planned. (`/admin/properties/categories`)
- **Planned Capabilities:**
  - Project-type taxonomy and badges
  - Configuration template defaults
  - Category landing page linkage

## 06 · Location Management (1)

### Countries (`PARTIAL`)
- **ID:** `core-locations-countries`
- **Description:** Top-level geographic root configuration supporting India-wide coverage today and structured multi-country expansion.
- **Available Today:** All-India State, District, City, and Locality hierarchy is operational today; multi-country root currency and unit localization is planned. (`/admin/locations`)
- **Planned Capabilities:**
  - Country-level activation and defaults
  - Regional currency and area unit presets
  - Localized postal code validation rules

## 07 · Payments and Revenue (6)

### Revenue Overview (`PARTIAL`)
- **ID:** `core-revenue-overview`
- **Description:** A planned executive financial summary aggregating verified Razorpay listing captures across brokers and self-owners.
- **Available Today:** Individual Razorpay listing orders and capture states are visible in Payments; period-over-period revenue breakdown dashboards are planned. (`/admin/payments`)
- **Planned Capabilities:**
  - Captured payment totals by broker vs. owner segment
  - New listing vs. 30-day renewal revenue split
  - Refund-adjusted net collection reporting

### Refund Management (`PARTIAL`)
- **ID:** `core-refund-management`
- **Description:** A planned administrative refund approval and reconciliation console with audit logs and entitlement revocation checks.
- **Available Today:** Refunded and partially refunded payment statuses are tracked in Payments; dual-approval refund initiation workflows are planned. (`/admin/payments`)
- **Planned Capabilities:**
  - Refund eligibility and policy verification
  - Audited approval workflow with reason capture
  - Automatic unconsumed listing period revocation

### Invoices (`PARTIAL`)
- **ID:** `core-invoices`
- **Description:** A planned billing document registry for managing GST tax invoice generation, credit notes, and acknowledgement records.
- **Available Today:** Non-GST verified Payment Acknowledgements are downloadable for captured orders today; compliant GST tax invoice numbering and PDF generation are planned. (`/admin/payments`)
- **Planned Capabilities:**
  - Sequential GST tax invoice generation
  - SAC code and GSTIN customer billing capture
  - Credit note issuance for reconciled refunds

### Wallet and Credits (`COMING_SOON`)
- **ID:** `core-wallet-and-credits`
- **Description:** A planned prepaid credit ledger for managing authorized commercial credits, expiry schedules, and audit adjustments.
- **Planned Capabilities:**
  - Prepaid broker and builder credit ledgers
  - Immutable debit and credit audit entries
  - Credit expiry and reconciliation controls

### Membership Plans (`COMING_SOON`)
- **ID:** `core-membership-plans`
- **Description:** A planned subscription plan catalog for configuring broker, agency, and builder tier entitlements once monetization unlocks.
- **Planned Capabilities:**
  - Role-scoped subscription tier configuration
  - Listing quota and renewal entitlement rules
  - Billing cycle and plan lifecycle governance

### Listing Promotions (`COMING_SOON`)
- **ID:** `core-listing-promotions`
- **Description:** A planned commercial visibility workspace for managing featured badges, search boosts, and promotional slots.
- **Planned Capabilities:**
  - Featured and spotlight promotion SKUs
  - Active campaign duration and placement caps
  - Transparent eligibility and moderation rules

## 08 · Website CMS (1)

### Website Popups (`PARTIAL`)
- **ID:** `core-website-popups`
- **Description:** A planned campaign modal manager for configuring frequency-capped announcements, lead capture modals, and consent notices.
- **Available Today:** Website controls and one-time early-access announcement governance exist today; a multi-campaign scheduled popup manager is planned. (`/admin/website`)
- **Planned Capabilities:**
  - Frequency-capped announcement popup rules
  - Route and audience targeting controls
  - Start and expiry date scheduling

## 09 · Analytics and Reports (7)

### Platform Analytics (`PARTIAL`)
- **ID:** `core-platform-analytics`
- **Description:** A planned executive analytics center consolidating marketplace inventory velocity, enquiries, and regional activity.
- **Available Today:** Real-time operational summary counts are visible on the Executive Dashboard; multi-period platform BI charts and cohort breakdowns are planned. (`/admin`)
- **Planned Capabilities:**
  - Multi-period marketplace activity trends
  - City and category supply-demand balance
  - Verified non-fabricated metric definitions

### User Growth (`COMING_SOON`)
- **ID:** `core-user-growth`
- **Description:** A planned acquisition and retention report tracking verified signups across buyers, owners, brokers, and builders.
- **Planned Capabilities:**
  - Role-segmented daily and monthly signup trends
  - Email and phone verification completion funnels
  - Returning account activity summaries

### Property Analytics (`PARTIAL`)
- **ID:** `core-property-analytics`
- **Description:** A planned supply and engagement workspace comparing listing approvals, view velocity, and expiry renewal rates.
- **Available Today:** Per-listing view tracking is operational for owners and brokers; an unlocked platform-wide property performance intelligence console is planned. (`/admin/analytics/market-intelligence`)
- **Planned Capabilities:**
  - Category and city listing view benchmarks
  - Approval turnaround time metrics
  - 30-day listing renewal rate tracking

### Lead Analytics (`COMING_SOON`)
- **ID:** `core-lead-analytics`
- **Description:** A planned demand intelligence workspace measuring enquiry distribution, site visit scheduling, and advertiser responsiveness.
- **Planned Capabilities:**
  - Enquiry volume by city, budget, and property type
  - Site visit confirmation and completion rates
  - Advertiser response latency benchmarks

### Revenue Analytics (`COMING_SOON`)
- **ID:** `core-revenue-analytics`
- **Description:** A planned financial intelligence dashboard tracking verified payment volumes, renewal retention, and refund ratios.
- **Planned Capabilities:**
  - Monthly captured payment trend visualization
  - Broker pack vs. owner listing contribution
  - Refund and failed checkout recovery analytics

### Traffic Analytics (`COMING_SOON`)
- **ID:** `core-traffic-analytics`
- **Description:** A planned audience insights view summarizing qualified public page discovery, search queries, and regional traffic.
- **Planned Capabilities:**
  - Qualified listing and city page view summaries
  - Top searched localities and filter combinations
  - Bot-filtered organic discovery trends

### Report Exports (`PARTIAL`)
- **ID:** `core-report-exports`
- **Description:** A planned authorized export center for generating audit-logged, formula-safe CSV and PDF management summaries.
- **Available Today:** Formula-safe, non-PII property CSV export is operational inside Property Management; scheduled multi-module export packs are planned. (`/admin/properties`)
- **Planned Capabilities:**
  - Permission-gated CSV and PDF export builder
  - Automatic PII redaction and formula sanitization
  - Export download audit trail

## 10 · Support and Moderation (4)

### User Complaints (`PARTIAL`)
- **ID:** `core-user-complaints`
- **Description:** A planned escalation desk for handling grievance filings, broker conduct complaints, and SLA-tracked resolutions.
- **Available Today:** User issues can currently be logged and managed via Support Tickets; structured grievance escalation workflows and SLA timers are planned. (`/admin/support/tickets`)
- **Planned Capabilities:**
  - Dedicated grievance categorization and SLA timers
  - Evidence attachment and case notes
  - Escalation routing to senior moderators

### Property Reports (`COMING_SOON`)
- **ID:** `core-property-reports`
- **Description:** A planned trust moderation queue dedicated to investigating inaccurate prices, sold-out listings, and photo misuse reports.
- **Planned Capabilities:**
  - Structured user listing report triage
  - Repeated-offender advertiser indicators
  - One-click audited listing pause workflow

### Dispute Management (`COMING_SOON`)
- **ID:** `core-dispute-management`
- **Description:** A planned case workspace for resolving lead quality disputes, commercial billing claims, and ownership conflicts.
- **Planned Capabilities:**
  - Structured dispute case timelines
  - Billing and ownership evidence review
  - Audited resolution outcomes

### Feedback Management (`COMING_SOON`)
- **ID:** `core-feedback-management`
- **Description:** A planned workspace for collecting and categorizing product usability feedback from buyers, owners, and brokers.
- **Planned Capabilities:**
  - Tagged product and search feedback inbox
  - Sentiment and issue theme grouping
  - Product roadmap escalation links

## 11 · Administration and Security (2)

### Roles and Permissions (`PARTIAL`)
- **ID:** `core-roles-and-permissions`
- **Description:** RBAC role governance enforcing strict least-privilege permissions across all 11 platform roles.
- **Available Today:** Server-enforced RBAC across 11 roles and 31 granular permissions is active today; a visual read/audit permission matrix editor is planned. (`/admin/users`)
- **Planned Capabilities:**
  - Interactive role-to-permission audit matrix
  - Scoped custom moderator role presets
  - Mandatory change approval logs

### Security Settings (`PARTIAL`)
- **ID:** `core-security-settings`
- **Description:** A planned security control center for reviewing session policies, MFA enforcement rules, and rate-limit postures.
- **Available Today:** Session hardening, CSRF guards, and feature rollout locks are enforced server-side; a dedicated security policy configuration UI is planned. (`/admin/settings/features`)
- **Planned Capabilities:**
  - Admin session timeout and rotation policies
  - MFA enforcement configuration for staff roles
  - Rate-limit and brute-force threshold visibility

## 12 · AI Command Center (8)

### AI Platform Assistant (`COMING_SOON`)
- **ID:** `adv-ai-platform-assistant`
- **Description:** A planned internal AI operations assistant to help Super Admins summarize moderation queues, audit trends, and platform tickets.
- **Planned Capabilities:**
  - Natural-language operational queue summaries
  - Read-only audit and policy lookup assistance
  - Human-approved workflow draft suggestions

### AI Property Verification (`COMING_SOON`)
- **ID:** `adv-ai-property-verification`
- **Description:** A planned computer-vision and metadata pre-check workspace assisting human moderators with listing completeness verification.
- **Planned Capabilities:**
  - Image clarity and watermark screening indicators
  - Specification consistency pre-checks
  - Human moderator decision support queues

### AI Fraud Detection (`COMING_SOON`)
- **ID:** `adv-ai-fraud-detection`
- **Description:** A planned risk-intelligence workspace surfacing anomalous account, pricing, and enquiry signals strictly for human investigation.
- **Planned Capabilities:**
  - Suspicious activity indicators
  - Risk review workflows
  - Human investigation support

### AI Lead Scoring (`COMING_SOON`)
- **ID:** `adv-ai-lead-scoring`
- **Description:** A planned buyer-intent prioritization model scoring enquiry completeness and verification signals transparently.
- **Planned Capabilities:**
  - Explainable enquiry intent indicators
  - Budget and locality match signals
  - Calibrated priority review controls

### AI Property Valuation (`COMING_SOON`)
- **ID:** `adv-ai-property-valuation`
- **Description:** A planned valuation calibration console for governing automated locality benchmarks and pricing confidence bounds.
- **Planned Capabilities:**
  - Locality price-per-sqft model governance
  - Outlier and confidence interval inspection
  - Circle-rate benchmark alignment controls

### AI Content Moderation (`COMING_SOON`)
- **ID:** `adv-ai-content-moderation`
- **Description:** A planned text and media safety review workspace flagging prohibited claims, off-platform spam, and policy violations for human review.
- **Planned Capabilities:**
  - Prohibited keyword and spam flagging
  - Image policy pre-screening cues
  - Human moderator override and audit logs

### AI Market Predictions (`COMING_SOON`)
- **ID:** `adv-ai-market-predictions`
- **Description:** A planned macro real-estate research workspace analyzing historical inventory and locality demand patterns without speculative promises.
- **Planned Capabilities:**
  - Historical city demand shift tracking
  - Supply-gap corridor identification
  - Research methodology transparency logs

### AI Business Intelligence (`COMING_SOON`)
- **ID:** `adv-ai-business-intelligence`
- **Description:** A planned executive insights layer synthesizing platform conversion bottlenecks, listing health, and operational anomalies.
- **Planned Capabilities:**
  - Automated weekly operational digest drafts
  - Anomaly detection across core KPIs
  - Drill-down links to verified source tables

## 13 · Marketing and Growth (10)

### Email Campaigns (`COMING_SOON`)
- **ID:** `adv-email-campaigns`
- **Description:** A planned outbound email workspace for sending consent-verified property alerts, newsletters, and owner updates.
- **Planned Capabilities:**
  - Consent-verified audience email broadcasts
  - Responsive brand-compliant templates
  - Bounce, unsubscribe, and delivery reporting

### WhatsApp Campaigns (`COMING_SOON`)
- **ID:** `adv-whatsapp-campaigns`
- **Description:** A planned Meta-approved WhatsApp Business broadcast console strictly scoped to opted-in recipients.
- **Planned Capabilities:**
  - Approved communication templates
  - Consent-based audience selection
  - Campaign reporting

### SMS Campaigns (`COMING_SOON`)
- **ID:** `adv-sms-campaigns`
- **Description:** A planned DLT-registered SMS messaging workspace for transactional updates and opt-in promotional announcements.
- **Planned Capabilities:**
  - TRAI DLT template ID management
  - DND and consent filtering enforcement
  - Carrier delivery status tracking

### Push Notification Campaigns (`COMING_SOON`)
- **ID:** `adv-push-notification-campaigns`
- **Description:** A planned web and mobile push engagement workspace for delivering saved-search and price-drop alerts.
- **Planned Capabilities:**
  - Opt-in device notification targeting
  - Quiet-hours and frequency cap enforcement
  - Click-through engagement reporting

### Marketing Automation (`COMING_SOON`)
- **ID:** `adv-marketing-automation`
- **Description:** A planned lifecycle journey builder coordinating onboarding nudges, draft-completion reminders, and renewal notices.
- **Planned Capabilities:**
  - Event-triggered onboarding sequences
  - Consent and suppression rule enforcement
  - Step-by-step journey completion metrics

### Referral Management (`COMING_SOON`)
- **ID:** `adv-referral-management`
- **Description:** A planned referral program manager tracking verified owner and broker invitations with anti-abuse safeguards.
- **Planned Capabilities:**
  - Referral code generation and attribution
  - Duplicate and self-referral abuse checks
  - Audited reward fulfillment logs

### Affiliate Management (`COMING_SOON`)
- **ID:** `adv-affiliate-management`
- **Description:** A planned partner attribution workspace managing approved real-estate publisher links and performance tracking.
- **Planned Capabilities:**
  - Approved affiliate partner onboarding
  - UTM and referral attribution tracking
  - Transparent commission review statements

### Coupon and Discount Management (`COMING_SOON`)
- **ID:** `adv-coupon-discount-management`
- **Description:** A planned promotional code engine governing redemption limits, eligible customer segments, and expiry windows.
- **Planned Capabilities:**
  - Percentage and flat-INR coupon rules
  - Role and minimum-order eligibility guards
  - Redemption caps and audit logs

### Campaign Analytics (`COMING_SOON`)
- **ID:** `adv-campaign-analytics`
- **Description:** A planned attribution dashboard comparing campaign reach, engagement, and verified listing or enquiry outcomes.
- **Planned Capabilities:**
  - Channel-level campaign attribution metrics
  - Unsubscribe and opt-out monitoring
  - Verified cost-per-acquisition summaries

### Audience Segmentation (`COMING_SOON`)
- **ID:** `adv-audience-segmentation`
- **Description:** A planned rule-based audience builder grouping opted-in accounts by city, role, and verified marketplace activity.
- **Planned Capabilities:**
  - City, role, and activity segment rules
  - Strict marketing consent filtering
  - Dynamic audience count previews

## 14 · Communication Center (7)

### Automated Voice Calling Agent (`COMING_SOON`)
- **ID:** `adv-automated-voice-calling-agent`
- **Description:** A planned voice operations console for governing strictly consented, TRAI-compliant automated qualification calls.
- **Planned Capabilities:**
  - Authorized calling workflows
  - Configurable scripts
  - Interaction history

### AI Customer Support Agent (`COMING_SOON`)
- **ID:** `adv-ai-customer-support-agent`
- **Description:** A planned guided support assistant answering verified FAQ queries with seamless human support escalation.
- **Planned Capabilities:**
  - Knowledge-base grounded FAQ guidance
  - Instant human ticket handoff triggers
  - Quality review and deflection logs

### Call Center Management (`COMING_SOON`)
- **ID:** `adv-call-center-management`
- **Description:** A planned inbound and outbound operations workspace organizing support desk queues, agent shifts, and call outcomes.
- **Planned Capabilities:**
  - Support desk queue routing rules
  - Agent availability and shift rosters
  - Callback SLA adherence tracking

### Call Recording and Analytics (`COMING_SOON`)
- **ID:** `adv-call-recording-analytics`
- **Description:** A planned quality-assurance archive for legally consented support call logs with strict retention and access audits.
- **Planned Capabilities:**
  - Consent-verified call metadata logs
  - Role-restricted QA playback auditing
  - Automated retention expiry enforcement

### Unified Communication Inbox (`COMING_SOON`)
- **ID:** `adv-unified-communication-inbox`
- **Description:** A planned omnichannel desk uniting web enquiries, support tickets, email threads, and authorized WhatsApp chats.
- **Planned Capabilities:**
  - Single thread view across supported channels
  - Internal team collision prevention
  - SLA response prioritization

### Communication Templates (`PARTIAL`)
- **ID:** `adv-communication-templates`
- **Description:** Central governance of transactional email, in-app, and future WhatsApp/SMS templates with variable validation.
- **Available Today:** Notification templates for platform email and in-app alerts are live today; multi-channel WhatsApp and DLT template approvals are planned. (`/admin/notifications/templates`)
- **Planned Capabilities:**
  - Versioned multi-channel message templates
  - Mandatory compliance footer enforcement
  - Live variable preview and testing

### Communication Automation (`COMING_SOON`)
- **ID:** `adv-communication-automation`
- **Description:** A planned orchestration engine coordinating multi-channel transactional notices, retries, and quiet-hour policies.
- **Planned Capabilities:**
  - Channel fallback and retry rules
  - User preference and quiet-hours checks
  - Delivery failure alerting

## 15 · Advanced CRM (8)

### Centralized CRM (`PARTIAL`)
- **ID:** `adv-centralized-crm`
- **Description:** Enterprise platform CRM unifying buyer journeys, advertiser accounts, enquiry timelines, and follow-up governance.
- **Available Today:** Admin enquiry triage, masked contact reveal, and CRM settings are operational today; full multi-entity lifecycle CRM views are planned. (`/admin/enquiries`)
- **Planned Capabilities:**
  - 360-degree buyer and advertiser interaction logs
  - Cross-listing requirement linking
  - Internal team ownership assignment

### Lead Distribution Engine (`COMING_SOON`)
- **ID:** `adv-lead-distribution-engine`
- **Description:** A planned rule engine automating fair, transparent routing of eligible marketplace leads to verified brokers.
- **Planned Capabilities:**
  - Configurable allocation rules
  - Eligible broker matching
  - Allocation history

### Lead Quality Monitoring (`COMING_SOON`)
- **ID:** `adv-lead-quality-monitoring`
- **Description:** A planned quality governance workspace auditing enquiry validity, spam spikes, and phone verification rates.
- **Planned Capabilities:**
  - Lead completeness review
  - Duplicate lead indicators
  - Lead quality reporting

### Duplicate Lead Detection (`COMING_SOON`)
- **ID:** `adv-duplicate-lead-detection`
- **Description:** A planned deduplication tool identifying repeat enquiries from the same buyer across short time windows.
- **Planned Capabilities:**
  - Cross-property repeat enquiry matching
  - Configurable deduplication time windows
  - Clean merge and billing protection cues

### Lead Scoring Rules (`COMING_SOON`)
- **ID:** `adv-lead-scoring-rules`
- **Description:** A planned deterministic rule builder allowing Super Admins to weight verified mobile, budget clarity, and visit intent.
- **Planned Capabilities:**
  - Weighted rule definitions without black-box opacity
  - Hot, warm, and standard threshold tuning
  - Historical score distribution simulation

### Sales Pipeline Management (`COMING_SOON`)
- **ID:** `adv-sales-pipeline-management`
- **Description:** A planned platform-level pipeline oversight console monitoring stage progression across brokerage and builder sales.
- **Planned Capabilities:**
  - Standardized deal stage governance
  - Stalled opportunity alerts
  - Regional pipeline conversion visibility

### Broker Performance Ranking (`COMING_SOON`)
- **ID:** `adv-broker-performance-ranking`
- **Description:** A planned merit-based broker scorecard measuring verified response time, listing accuracy, and customer feedback.
- **Planned Capabilities:**
  - Transparent response-time and accuracy metrics
  - City-tier broker reliability benchmarks
  - Quality coaching and compliance visibility

### Customer Lifecycle Management (`COMING_SOON`)
- **ID:** `adv-customer-lifecycle-management`
- **Description:** A planned retention workspace tracking home-seeker and property-owner milestones from signup through transaction closure.
- **Planned Capabilities:**
  - Milestone tracking across seeker and owner journeys
  - Dormant account re-engagement cues
  - Satisfaction and support touchpoint history

## 16 · Financial Operations (8)

### Commission Management (`COMING_SOON`)
- **ID:** `adv-commission-management`
- **Description:** A planned commercial accounting workspace for recording approved developer or referral commission structures.
- **Planned Capabilities:**
  - Tiered partner commission schedules
  - Milestone-based accrual tracking
  - Audited approval before payout release

### Broker Payouts (`COMING_SOON`)
- **ID:** `adv-broker-payouts`
- **Description:** A planned settlement ledger tracking KYC-verified partner payouts, TDS deductions, and bank transfer references.
- **Planned Capabilities:**
  - KYC-gated payout eligibility verification
  - TDS calculation and settlement batch records
  - Bank UTR reconciliation logs

### Revenue Forecasting (`COMING_SOON`)
- **ID:** `adv-revenue-forecasting`
- **Description:** A planned financial planning workspace modeling renewal cohorts and listing volume scenarios from historical captures.
- **Planned Capabilities:**
  - Historical renewal-rate baseline projections
  - Editable growth scenario assumptions
  - Variance tracking against actual captures

### GST and Tax Reports (`COMING_SOON`)
- **ID:** `adv-gst-and-tax-reports`
- **Description:** A planned statutory accounting export center preparing GSTR-ready sales registers, HSN/SAC summaries, and credit notes.
- **Planned Capabilities:**
  - State-wise CGST, SGST, and IGST registers
  - B2B GSTIN vs. B2C invoice summaries
  - Accountant-ready monthly CSV schedules

### Expense Management (`COMING_SOON`)
- **ID:** `adv-expense-management`
- **Description:** A planned internal finance tracker organizing cloud, marketing, payment gateway, and operational vendor costs.
- **Planned Capabilities:**
  - Categorized platform operating expenses
  - Vendor invoice reference tracking
  - Department budget variance summaries

### Profit and Loss Reports (`COMING_SOON`)
- **ID:** `adv-profit-and-loss-reports`
- **Description:** A planned executive financial statement view combining verified revenue collections with recorded operating expenses.
- **Planned Capabilities:**
  - Monthly and quarterly P&L summaries
  - Gateway fee and refund netting
  - Exportable board reporting schedules

### Payment Reconciliation (`COMING_SOON`)
- **ID:** `adv-payment-reconciliation`
- **Description:** A planned financial verification workspace comparing internal payment orders against Razorpay settlement reports.
- **Planned Capabilities:**
  - Payment record comparison
  - Transaction mismatch identification
  - Financial review workflows

### Financial Audit Center (`COMING_SOON`)
- **ID:** `adv-financial-audit-center`
- **Description:** A planned read-only financial audit vault providing immutable order, refund, invoice, and settlement evidence packs.
- **Planned Capabilities:**
  - Immutable financial ledger verification
  - Auditor-scoped read-only evidence exports
  - Discrepancy sign-off records

## 17 · Trust Safety and Compliance (9)

### Advanced KYC Management (`PARTIAL`)
- **ID:** `adv-advanced-kyc-management`
- **Description:** Structured identity and business credential verification governance for brokers, agencies, builders, and owners.
- **Available Today:** Manual business and account verification review is live under Verifications; automated KYC provider checks and expiry reminders are planned. (`/admin/verifications`)
- **Planned Capabilities:**
  - Consent-based identity and PAN/GST verification
  - Document expiry re-verification reminders
  - Encrypted KYC artifact retention controls

### RERA Verification (`COMING_SOON`)
- **ID:** `adv-rera-verification`
- **Description:** A planned compliance workspace assisting reviewers in validating state RERA registration numbers for projects and brokers.
- **Planned Capabilities:**
  - State-wise RERA format and registry verification
  - Project and agent RERA validity tracking
  - Public verified RERA badge governance

### Property Document Verification (`COMING_SOON`)
- **ID:** `adv-property-document-verification`
- **Description:** A planned restricted review desk for verifying uploaded ownership proofs with strict access logs and redaction.
- **Planned Capabilities:**
  - Time-limited signed viewer for private ownership proofs
  - Mandatory reviewer access audit logging
  - Structured verification checklist sign-off

### Fraud Investigation Center (`COMING_SOON`)
- **ID:** `adv-fraud-investigation-center`
- **Description:** A planned case-management workspace for trust analysts investigating coordinated spam, impersonation, or payment abuse.
- **Planned Capabilities:**
  - Linked account and device pattern investigation
  - Case notes and evidence chronology
  - Audited account restriction workflows

### Duplicate Property Detection (`COMING_SOON`)
- **ID:** `adv-duplicate-property-detection`
- **Description:** A planned moderation assistant flagging suspected duplicate property listings across photos, addresses, and specs.
- **Planned Capabilities:**
  - Potential duplicate listing identification
  - Property similarity review
  - Manual resolution workflows

### Risk Monitoring (`COMING_SOON`)
- **ID:** `adv-risk-monitoring`
- **Description:** A planned trust-signals monitor surfacing unusual login spikes, payment failure clusters, and abuse velocity.
- **Planned Capabilities:**
  - Platform abuse and spike indicators
  - Threshold-based analyst alert queues
  - Incident severity tracking

### Consent Management (`COMING_SOON`)
- **ID:** `adv-consent-management`
- **Description:** A planned DPDP-aligned consent registry tracking user communication, contact-sharing, and marketing opt-in history.
- **Planned Capabilities:**
  - Timestamped consent grant and withdrawal logs
  - Policy version acceptance records
  - Channel-level suppression verification

### Privacy Request Management (`COMING_SOON`)
- **ID:** `adv-privacy-request-management`
- **Description:** A planned data-subject request desk managing account export, correction, and erasure requests under statutory timelines.
- **Planned Capabilities:**
  - Verified data access and deletion ticket queue
  - Statutory SLA countdown tracking
  - Audited anonymization completion proofs

### Compliance Center (`COMING_SOON`)
- **ID:** `adv-compliance-center`
- **Description:** A planned governance hub consolidating DPDP, RERA disclosure, IT Rules grievance, and audit readiness checklists.
- **Planned Capabilities:**
  - Regulatory readiness checklist tracking
  - Grievance officer reporting summaries
  - Policy archive and review schedules

## 18 · SEO and Growth Intelligence (8)

### SEO Command Center (`PARTIAL`)
- **ID:** `adv-seo-command-center`
- **Description:** Unified SEO governance workspace coordinating canonical rules, structured data, redirects, and search health.
- **Available Today:** Core SEO metadata, canonical configuration, and redirect management are operational under /admin/seo; full automated SEO health monitoring is planned. (`/admin/seo`)
- **Planned Capabilities:**
  - Website SEO monitoring
  - Search performance reporting
  - Page optimization workflows

### Keyword Tracking (`COMING_SOON`)
- **ID:** `adv-keyword-tracking`
- **Description:** A planned organic visibility workspace tracking ranking trends across Indian city, locality, and BHK search queries.
- **Planned Capabilities:**
  - City and locality keyword position tracking
  - Landing page keyword cannibalization alerts
  - Historical ranking trend charts

### Competitor Intelligence (`COMING_SOON`)
- **ID:** `adv-competitor-intelligence`
- **Description:** A planned market benchmarking console comparing public category coverage and organic share across real-estate portals.
- **Planned Capabilities:**
  - City inventory coverage benchmarks
  - Public landing page gap analysis
  - Category visibility comparison reports

### Google Search Console Integration (`COMING_SOON`)
- **ID:** `adv-google-search-console-integration`
- **Description:** A planned authorized integration importing verified Search Console impressions, clicks, and indexing coverage issues.
- **Planned Capabilities:**
  - Verified Search Console property sync
  - Indexing error and crawl anomaly surfacing
  - Query-to-landing-page CTR reporting

### Google Analytics Integration (`COMING_SOON`)
- **ID:** `adv-google-analytics-integration`
- **Description:** A planned consent-compliant analytics connector synchronizing aggregate acquisition and landing-page performance metrics.
- **Planned Capabilities:**
  - Authorized GA4 property connection
  - Landing page engagement reporting
  - Consent-mode compliance configuration

### Dynamic Sitemap Management (`PARTIAL`)
- **ID:** `adv-dynamic-sitemap-management`
- **Description:** Automated XML sitemap generation and indexability controls covering cities, localities, projects, and live listings.
- **Available Today:** Live /sitemap.xml and robots.txt generation are operational today; partitioned multi-index sitemap health controls are planned. (`/admin/seo`)
- **Planned Capabilities:**
  - Partitioned city, project, and listing sitemap indices
  - Automatic exclusion of expired or noindex URLs
  - Last-modified freshness diagnostics

### Local SEO Automation (`COMING_SOON`)
- **ID:** `adv-local-seo-automation`
- **Description:** A planned programmatic SEO template engine maintaining clean metadata and schema across thousands of Indian localities.
- **Planned Capabilities:**
  - Rule-based locality title and description templates
  - Thin-page threshold protection
  - Breadcrumb and RealEstateListing JSON-LD checks

### AI Content Studio (`COMING_SOON`)
- **ID:** `adv-ai-content-studio`
- **Description:** A planned editorial drafting workspace assisting content teams with localized buying guides subject to human editorial review.
- **Planned Capabilities:**
  - Structured locality guide outline drafting
  - Fact-checking and editorial approval workflow
  - Internal linking recommendations

## 19 · Advertising Management (6)

### Advertisement Manager (`COMING_SOON`)
- **ID:** `adv-advertisement-manager`
- **Description:** A planned ad-operations center managing approved marketplace placements, flight dates, and creative moderation.
- **Planned Capabilities:**
  - Ad slot inventory and placement governance
  - Creative moderation before activation
  - Scheduled start and end date controls

### Sponsored Property Campaigns (`COMING_SOON`)
- **ID:** `adv-sponsored-property-campaigns`
- **Description:** A planned sponsored-listing manager controlling clearly disclosed paid property placements in search results.
- **Planned Capabilities:**
  - City and category sponsored listing slots
  - Clear Sponsored disclosure badge enforcement
  - Frequency capping and pacing rules

### Banner Advertisement Management (`COMING_SOON`)
- **ID:** `adv-banner-advertisement-management`
- **Description:** A planned display-banner workflow governing developer launch creatives across desktop and mobile slots without layout shift.
- **Planned Capabilities:**
  - Responsive desktop and mobile banner slots
  - Brand quality and CLS size validation
  - City-targeted display scheduling

### Advertiser Accounts (`COMING_SOON`)
- **ID:** `adv-advertiser-accounts`
- **Description:** A planned commercial account directory for verified developers, agencies, and partner brands running platform campaigns.
- **Planned Capabilities:**
  - Verified advertiser billing profiles
  - Campaign spend cap governance
  - Account approval and suspension controls

### Advertisement Revenue (`COMING_SOON`)
- **ID:** `adv-advertisement-revenue`
- **Description:** A planned commercial ledger summarizing verified ad bookings, invoice settlements, and slot utilization rates.
- **Planned Capabilities:**
  - Slot-by-slot booked ad revenue tracking
  - Active inventory fill-rate summaries
  - Settled invoice reconciliation views

### Advertisement Performance Reports (`COMING_SOON`)
- **ID:** `adv-advertisement-performance-reports`
- **Description:** A planned advertiser reporting suite tracking bot-filtered impressions, clicks, and attributed campaign enquiries.
- **Planned Capabilities:**
  - Bot-filtered impression and click counts
  - Campaign CTR and enquiry summaries
  - Shareable advertiser summary exports

## 20 · Platform Infrastructure (9)

### API Management (`COMING_SOON`)
- **ID:** `adv-api-management`
- **Description:** A planned developer governance console for managing scoped partner API keys, rate limits, and token revocation.
- **Planned Capabilities:**
  - Scoped API key issuance and rotation
  - Per-client rate-limit quotas
  - Request error and usage audit trails

### Webhook Management (`COMING_SOON`)
- **ID:** `adv-webhook-management`
- **Description:** A planned event-delivery console for inspecting signed outbound webhooks, retry queues, and provider webhook health.
- **Planned Capabilities:**
  - Signed webhook endpoint configuration
  - Delivery attempt and retry inspection
  - Dead-letter replay controls

### Integration Marketplace (`COMING_SOON`)
- **ID:** `adv-integration-marketplace`
- **Description:** A planned connector registry displaying verified third-party integrations across payments, maps, CDN, and CRM tools.
- **Planned Capabilities:**
  - Authorized connector status overview
  - Environment credential validation checks
  - Integration health and version notes

### System Health Monitoring (`PARTIAL`)
- **ID:** `adv-system-health-monitoring`
- **Description:** Platform health diagnostics monitoring application responsiveness, service dependencies, and incident posture.
- **Available Today:** Core runtime performance diagnostics are available at /admin/system/performance; live multi-service availability and incident alerting are planned. (`/admin/system/performance`)
- **Planned Capabilities:**
  - Application health indicators
  - Service availability monitoring
  - Operational incident reporting

### Server Performance (`COMING_SOON`)
- **ID:** `adv-server-performance`
- **Description:** A planned observability panel surfacing verified route latencies, cache hit ratios, and serverless runtime telemetry.
- **Planned Capabilities:**
  - P95 API and SSR latency distributions
  - Cache hit-rate diagnostics
  - Slow endpoint bottleneck alerts

### Error Monitoring (`COMING_SOON`)
- **ID:** `adv-error-monitoring`
- **Description:** A planned exception-tracking console aggregating server and client runtime errors without capturing sensitive PII.
- **Planned Capabilities:**
  - Grouped runtime exception timelines
  - Release regression correlation
  - PII-scrubbed diagnostic stack traces

### Database Health (`COMING_SOON`)
- **ID:** `adv-database-health`
- **Description:** A planned read-only database telemetry panel surfacing connection pool status, slow query alerts, and storage growth.
- **Planned Capabilities:**
  - Connection pool and replication indicators
  - Slow query index optimization cues
  - Storage capacity threshold alerts

### Backup Management (`COMING_SOON`)
- **ID:** `adv-backup-management`
- **Description:** A planned disaster-recovery governance console tracking automated snapshot verification and restore-drill audit logs.
- **Planned Capabilities:**
  - Automated backup completion verification
  - Retention schedule compliance status
  - Audited recovery drill documentation

### Background Job Monitoring (`COMING_SOON`)
- **ID:** `adv-background-job-monitoring`
- **Description:** A planned worker-queue dashboard monitoring scheduled expiry jobs, notification dispatches, and retry backlogs.
- **Planned Capabilities:**
  - Scheduled job execution history
  - Failed job retry diagnostics
  - Queue depth and latency visibility

## 21 · Business Operations (8)

### Employee Management (`COMING_SOON`)
- **ID:** `adv-employee-management`
- **Description:** A planned internal staff directory tracking department roles, reporting lines, and operational seat assignments.
- **Planned Capabilities:**
  - Internal team directory and departments
  - Role onboarding and offboarding checklists
  - Regional territory ownership records

### Internal Task Management (`COMING_SOON`)
- **ID:** `adv-internal-task-management`
- **Description:** A planned internal operations board coordinating moderation escalations, verification follow-ups, and editorial deadlines.
- **Planned Capabilities:**
  - Assignable operational task queues
  - Due dates and escalation priorities
  - Linked listing or account context

### Team Performance (`COMING_SOON`)
- **ID:** `adv-team-performance`
- **Description:** A planned operations productivity view measuring moderation SLA turnaround, ticket closure speed, and review quality.
- **Planned Capabilities:**
  - Moderation review turnaround benchmarks
  - Support ticket resolution SLA metrics
  - Quality audit accuracy summaries

### Internal Approval Workflows (`COMING_SOON`)
- **ID:** `adv-internal-approval-workflows`
- **Description:** A planned maker-checker governance system enforcing dual sign-off for sensitive pricing, refund, and policy actions.
- **Planned Capabilities:**
  - Maker-checker review rules for sensitive changes
  - Multi-step approval routing
  - Immutable sign-off audit records

### Vendor Management (`COMING_SOON`)
- **ID:** `adv-vendor-management`
- **Description:** A planned procurement workspace organizing third-party platform vendors, contracts, and renewal schedules.
- **Planned Capabilities:**
  - Approved platform vendor directory
  - Contract term and SLA tracking
  - Vendor renewal reminder schedules

### Partner Management (`COMING_SOON`)
- **ID:** `adv-partner-management`
- **Description:** A planned strategic alliance workspace managing banking, legal, and regional real-estate ecosystem partnerships.
- **Planned Capabilities:**
  - Partner organization profiles and territories
  - Agreement status and contact directories
  - Partner referral performance summaries

### Franchise Management (`COMING_SOON`)
- **ID:** `adv-franchise-management`
- **Description:** A planned regional franchise console governing territorial brokerage partners, brand standards, and compliance checks.
- **Planned Capabilities:**
  - Regional franchise territory mapping
  - Brand and quality compliance reviews
  - Franchise onboarding workflows

### Multi-Region Operations (`COMING_SOON`)
- **ID:** `adv-multi-region-operations`
- **Description:** A planned regional operations console coordinating city launch playbooks, local teams, and state-level compliance.
- **Planned Capabilities:**
  - City launch readiness checklists
  - Regional moderation queue partitioning
  - State-wise operational KPI comparisons

## 22 · Property Services Ecosystem (8)

### Home Loan Partners (`PARTIAL`)
- **ID:** `adv-home-loan-partners`
- **Description:** Banking and HFC partner directory governing verified mortgage partner rates and opt-in customer financing workflows.
- **Available Today:** Home loan partner routes exist behind the home-loans rollout gate; full verified partner onboarding and SLA tracking are planned. (`/admin/home-loans/partners`)
- **Planned Capabilities:**
  - Verified bank and HFC partner profiles
  - Indicative interest rate schedule governance
  - Consent-based buyer application routing

### Legal Service Providers (`COMING_SOON`)
- **ID:** `adv-legal-service-providers`
- **Description:** A planned vetted real-estate legal partner directory supporting title verification and agreement drafting referrals.
- **Planned Capabilities:**
  - Vetted property lawyer and firm listings
  - City-wise legal service coverage
  - Customer service request tracking

### Interior Designer Partners (`COMING_SOON`)
- **ID:** `adv-interior-designer-partners`
- **Description:** A planned curated interior design partner catalog connecting new homebuyers with verified studios.
- **Planned Capabilities:**
  - Verified interior studio portfolios
  - City availability and budget tier filters
  - Opt-in buyer consultation routing

### Packers and Movers (`COMING_SOON`)
- **ID:** `adv-packers-and-movers`
- **Description:** A planned relocation partner directory offering verified moving quotes for buyers and tenants shifting homes.
- **Planned Capabilities:**
  - Vetted city and intercity relocation partners
  - Transparent quote request tracking
  - Post-move service quality ratings

### Property Inspection Partners (`COMING_SOON`)
- **ID:** `adv-property-inspection-partners`
- **Description:** A planned network of certified technical inspectors performing physical home quality and handover checks.
- **Planned Capabilities:**
  - Certified inspector coverage by city
  - Standardized inspection report templates
  - Booking and completion verification

### Rental Management Services (`COMING_SOON`)
- **ID:** `adv-rental-management-services`
- **Description:** A planned platform oversight console for managed rental onboarding, agreements, and tenancy support once BE-12 unlocks.
- **Planned Capabilities:**
  - Managed rental service catalog governance
  - Tenancy onboarding compliance workflows
  - Owner and tenant support escalation

### Maintenance Service Partners (`COMING_SOON`)
- **ID:** `adv-maintenance-service-partners`
- **Description:** A planned verified home-maintenance partner registry supporting plumbing, electrical, painting, and deep-cleaning services.
- **Planned Capabilities:**
  - Service category and locality coverage
  - Partner verification and SLA standards
  - Completed work order quality reviews

### Insurance Partners (`COMING_SOON`)
- **ID:** `adv-insurance-partners`
- **Description:** A planned IRDAI-compliant partner referral catalog connecting homeowners with authorized home-structure insurance providers.
- **Planned Capabilities:**
  - Authorized insurer partner disclosures
  - Home structure and contents product links
  - Compliance-reviewed referral tracking

## 23 · Product Intelligence (8)

### User Behavior Analytics (`COMING_SOON`)
- **ID:** `adv-user-behavior-analytics`
- **Description:** A planned privacy-first product analytics console examining aggregate search, filter, and listing discovery journeys.
- **Planned Capabilities:**
  - Aggregated search filter usage metrics
  - Zero-result search query diagnostics
  - Privacy-safe anonymous journey summaries

### Conversion Funnel Analysis (`COMING_SOON`)
- **ID:** `adv-conversion-funnel-analysis`
- **Description:** A planned funnel diagnostics workspace measuring drop-offs across search, property details, enquiries, and posting wizards.
- **Planned Capabilities:**
  - Search-to-detail-to-enquiry funnel metrics
  - Post Property step completion diagnostics
  - Desktop vs. mobile conversion comparisons

### Session Replay (`COMING_SOON`)
- **ID:** `adv-session-replay`
- **Description:** A planned strictly opt-in UX diagnostics capability with mandatory PII masking for resolving usability regressions.
- **Planned Capabilities:**
  - Consent-gated anonymous UI diagnostics
  - Automatic masking of all forms and PII
  - Short retention UX bug investigation clips

### A/B Testing (`COMING_SOON`)
- **ID:** `adv-ab-testing`
- **Description:** A planned experimentation platform governing controlled UI tests with statistical significance and guardrail checks.
- **Planned Capabilities:**
  - Controlled variant allocation and targeting
  - Primary conversion and guardrail metrics
  - Audited experiment start and stop logs

### Feature Usage Analytics (`COMING_SOON`)
- **ID:** `adv-feature-usage-analytics`
- **Description:** A planned adoption dashboard tracking engagement across calculators, saved searches, comparison tools, and dashboards.
- **Planned Capabilities:**
  - Module-by-module active adoption rates
  - Role-segmented tool utilization trends
  - Underutilized workflow identification

### Customer Retention Analytics (`COMING_SOON`)
- **ID:** `adv-customer-retention-analytics`
- **Description:** A planned cohort workspace measuring repeat visits, owner renewal loyalty, and multi-month broker workspace retention.
- **Planned Capabilities:**
  - Weekly and monthly returning cohort curves
  - Broker and owner renewal retention tracking
  - Churn signal early identification

### Product Roadmap Management (`COMING_SOON`)
- **ID:** `adv-product-roadmap-management`
- **Description:** A planned internal planning workspace linking verified customer demand signals to prioritized platform delivery phases.
- **Planned Capabilities:**
  - Prioritized initiative tracking across roles
  - Dependency and backend readiness mapping
  - Release milestone documentation

### Customer Feedback Intelligence (`COMING_SOON`)
- **ID:** `adv-customer-feedback-intelligence`
- **Description:** A planned theme-clustering workspace synthesizing support tickets and user feedback into actionable product improvements.
- **Planned Capabilities:**
  - Recurring issue and feature request grouping
  - Role-based pain point prioritization
  - Closed-loop ticket resolution tagging

