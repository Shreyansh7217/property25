# Monitoring, Telemetry & Observability (Super Prompt 18)

## 1. Architecture (`src/modules/monitoring/service.ts`)
- **Database Model**: `SystemTelemetryEvent` (`kind`, `routeOrOperation`, `method`, `statusCode`, `durationMs`, `metricName`, `metricValue`, `metricRating`, `errorCode`, `sanitizedMessage`, `metadata`, `createdAt`).
- **Sensitive Data Masking (`maskSensitiveTelemetryString`)**:
  - Automatically redacts passwords, tokens, API keys, cookie values, email addresses (`[MASKED_EMAIL]`), and `+91` phone numbers before persistence.
- **Dashboard (`/admin/system/performance`)**:
  - Displays live PostgreSQL ping latency, Core Web Vitals field distributions (`p50`, `p95`, `avg`), server route/DB latency percentiles, outbox/reminder queue counts, and sanitized server error logs.
