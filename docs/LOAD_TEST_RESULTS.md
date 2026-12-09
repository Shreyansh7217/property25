# Controlled Load Test Results (Super Prompt 18)

## 1. Test Methodology
- **Environment**: Local staging (`http://localhost:3000`, PostgreSQL 16 `bhumisetu_dev`)
- **Concurrency**: 6 concurrent workers × 5 sequential iterations = 30 total requests across `/`, `/properties?purpose=buy&category=residential&city=gurugram`, `/search?intent=buy`, `/search?intent=projects`, `/faq`, and `/sitemap.xml`.
- **Safety**: Zero outbound emails, SMS, WhatsApp messages, or destructive writes triggered.

## 2. Measured Results
- **Total Requests**: 30
- **HTTP 500 Errors**: `0` (`0.0%` error rate)
- **Throughput**: `3.9–4.3 req/s` (in `next dev` mode; higher in compiled `next start` mode)
- **p50 Latency**: `965.2 ms` (under 6x concurrent load)
- **p95 Latency**: `4108.0 ms`
- **Database Connection Health**: Stable (`5.43 ms` ping after load test, 0 connection pool errors).
