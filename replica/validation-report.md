# AgriDesk: production-readiness validation

Date: 2026-12-03 · Branch `refine/prod-grade` (not committed yet)

## Verdict: GO for hosting, with 3 tasks to do before taking real payments

The app was tested in its production setup: the `prod` profile on PostgreSQL 16, Flyway migrations, the production web build and Razorpay configured. The validation found **4 real defects**. All 4 are fixed, and each fix was tested again.

## What was run

| Suite | What it covers | Result |
| --- | --- | --- |
| Backend JUnit + MockMvc | business rules, roles, tenancy, GST, FIFO, cancel, and a new concurrency regression test | **94 / 94** |
| Deep probes (`docs/deep-validation.py`) | auth, billing maths, ledger, concurrency, tenant isolation, staff/owner roles, subscription expiry, input hygiene, webhook signatures, security headers, CORS, hidden admin endpoints | **116 / 116** |
| Playwright, real browser | every screen and flow, including the phone-width check | **25 / 25** |
| PowerShell live suite (`docs/e2e-test.ps1`) | API contract end to end | **56 / 56** |
| Rate-limit attack (default limits) | forged `X-Forwarded-For` | now blocked |
| Scale test | 1 shop, 300 farmers, 3,000 bills (9,000 items), 1,500 payments | see below |

To re-run the probes:

```
python3 docs/deep-validation.py [API_URL] --pg-container agridesk-pg --pg-db <db>
```

## Defects found and fixed

| # | Severity | Defect | Fix |
| --- | --- | --- | --- |
| 1 | **Critical** | A farmer's udhari balance could be silently wrong. With 25 entries of ₹10 made at the same moment, the balance came out ₹40 instead of ₹250. With 20 credit bills and 20 payments made together, it came out ₹200 instead of ₹0. This happens when two counters or staff save at once. | Every balance change is now a single atomic SQL increment (`FarmerRepository.adjustBalance`). The column can't be overwritten by normal entity saves. A regression test (`ConcurrentBalanceTest`) guards this. |
| 2 | High | Anyone could bypass the signup and login IP rate limits by sending a fake `X-Forwarded-For` header: 7 of 7 signups got through against a limit of 5. | The app now uses Tomcat's proxy handling, which reads the IP the hosting proxy appended, not the one the client wrote. Verified: forged headers are throttled, and real distinct clients are still counted separately. HSTS still works behind HTTPS. |
| 3 | Medium | The bills list was 4 MB for a shop with a year of bills, which is slow on 4G. | gzip compression for JSON. Bills went from 4 MB to 448 KB, and the ledger from 828 KB to 217 KB. |
| 4 | Medium | One database query per bill when listing bills (N+1). | Hibernate batch fetching. Bills went from 390 ms to about 105 ms, and the ledger from 169 ms to about 43 ms. |

## Scale result (one busy shop, on a laptop, against Postgres)

| Endpoint | Time | Size (gzip) |
| --- | --- | --- |
| Create bill (16 at a time) | p50 52 ms, p95 83 ms | n/a |
| Dashboard | 11 ms | 2 KB |
| Farmers (300) | 4 ms | 10 KB |
| Bills (3,000) | ~105 ms | 448 KB |
| Ledger (4,500 entries) | ~43 ms | 217 KB |
| Farmer statement | 2 ms | 1 KB |

All 3,000 bills and 1,500 payments succeeded, and the balances add up exactly.

## Checked and passing (highlights)
- **Tenant isolation:** shop B gets 404 on every read, edit, delete and statement for shop A's farmers, bills, products, staff and ledger.
- **Roles:** staff can't delete, cancel bills, change settings or manage staff (403). A removed staff member's token stops working at once.
- **Subscription:** after expiry, every read still works, writes get 402 `subscription_expired`, and paying and changing the password still work.
- **Money:**
  - GST is split into CGST and SGST, rounded to the paisa, with the odd paisa going to SGST.
  - Overpayment is capped at the bill total.
  - Cancelling a bill reverses stock and udhari exactly once.
  - Bill numbers are never reused.
  - Stock can't be oversold, expired batches are never sold, and stock is used FIFO by expiry.
- **Input:**
  - Script- and SQL-looking text is stored as plain text.
  - Hindi round-trips correctly.
  - `+91` phone numbers are normalised.
  - A 3 MB body is rejected.
  - Malformed JSON, unknown routes and wrong methods get clean errors with no internals.
- **Webhook:** unsigned and wrongly signed webhooks are rejected (400). A validly signed webhook for an unknown order is acknowledged and ignored. A signed but malformed webhook never causes a 500. (Activating the same payment twice is idempotent, as covered by the backend tests.)
- **Exposure:** Swagger, `/v3/api-docs`, the H2 console, `/actuator/env` and `/actuator/heapdump` are all closed in prod. Headers: nosniff, `X-Frame-Options: DENY`, referrer policy and HSTS. CORS allows only the configured web origin.

## Before taking real payments (needed, not blockers for hosting)
1. **Legal pages:** privacy policy, terms, refund/cancellation policy and a contact page. Razorpay asks for these before it activates live mode.
2. **Forgot password:** there is no self-serve reset yet; it needs an email service such as Resend. Until then, reset passwords by hand on request.
3. **Database backups:** turn on daily backups for the managed Postgres. Do one test restore.

## Known limits (fine for launch, revisit later)
- **Lists aren't paginated.** They are fine up to about 3,000 bills, roughly a year for a typical shop. Add pagination or a date range before shops pass about 10,000 bills.
- **Rate limits are kept in memory.** They are correct for a single API instance and reset on restart. Move them to Redis or Postgres only if you run more than one instance.
- **No idempotency key on bill creation.** The UI disables the button while saving, but a network retry could in theory create a duplicate. The owner can cancel the duplicate.
- **The login token is stored in `localStorage`.** This is mitigated by the strict CSP. Move it to an httpOnly cookie later if needed.

## Hosting checklist (next step)
- **API (Render, from `render.yaml`):**
  - Use a paid instance: free instances sleep, and the first request then takes about 30 s.
  - Set `JWT_SECRET` (`openssl rand -base64 48`), `CORS_ORIGINS` (the Vercel URL), and the `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` values.
  - The database variables are wired automatically.
- **Postgres:** use a paid plan, because free Render databases expire. Turn backups on.
- **Web (Vercel):** set `NEXT_PUBLIC_API_URL` to the API URL. Add the API origin to the CSP `connect-src`, which `next.config.ts` reads from that variable.
- **Razorpay:** point the webhook at `https://<api>/api/payment/webhook` with the same secret. Test with test keys first.
- **After deploy:**
  - Run `python3 docs/deep-validation.py https://<api>` against a staging database, never the live one.
  - Check one login failure in the API logs to confirm the real client IP is seen. If every request shows the same IP, set `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES`.
