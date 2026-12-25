# 22 — Privacy and Sensitive Data Audit

- **Protected Buyer Contacts:** Lead CRM and Lead Details preserve existing server contact-masking rules; Business Analytics exposes strictly aggregated counts and percentages with zero buyer phone numbers, emails, or PII.
- **No Sensitive Data in URLs or LocalStorage:** Breadcrumbs never display raw database IDs (`resolveBrokerBreadcrumbs`); `localStorage` stores ONLY non-sensitive UI preferences (`p25.broker.sidebarCollapsed` and `p25.broker.navGroups`) — zero tokens, zero passwords, zero customer PII.
- **Private Cache Isolation:** Every broker SSR page exports `dynamic = "force-dynamic"`, and client refreshes across Analytics, Payments, Leads, Notifications, and Agency consoles pass `cache: "no-store"`.
- **Safe Action URLs:** `BrokerNotificationsConsole` restricts `Open` links strictly to relative internal paths (`item.actionUrl.startsWith("/")`), preventing open-redirect injection.
- **Zero New Tracking or External Data Transmission:** Phases 29–35 introduced zero third-party analytics SDKs, zero LLM/telephony API calls, and zero new tracking cookies.
