# Backend: AgriDesk API

Status after the production-hardening pass (branch `refine/prod-grade`).

## Auth
- [x] Email + password signup/login, bcrypt, JWT (7 days). Email lower-cased.
- [x] Roles: `owner` / `staff`, enforced with `@PreAuthorize` (see table in `architecture.md`).
- [x] Removed staff lose access immediately (filter checks the user still exists).
- [x] Change password (`PUT /api/auth/password`, needs the current password).
- [x] Login throttling: 10 failures / 15 min per IP and per email; signups 5 / 15 min per IP.
- [ ] **Forgot password / email verification**: needs an email provider (Resend/Postmark) on
      the user's own domain. Owner can reset a staff member by removing + re-adding them for now.
- [ ] Account deletion (DPDP Act request): manual via support until a self-serve flow is built.
- Token storage stays in localStorage (ADR-0003); CSP on the web app limits XSS exposure.

## Database
- [x] Flyway migrations (`db/migration`), `ddl-auto: validate` everywhere; tests run the real migrations.
- [x] Every query scoped by dealer; cross-dealer tests in `MultiTenantIsolationTest`, `MoneyAndStockRulesTest`.
- [x] Money `numeric(12,2)` / `BigDecimal`, HALF_UP to paise.
- [x] Constraints: unique bill serial per dealer, non-negative stock, enum checks, FKs with explicit ON DELETE.
- [x] Verified on PostgreSQL 16 (Docker): migration, validation, 10 concurrent bills -> 10 unique serials, no oversell.
- [ ] Backups: enable daily backups + point-in-time restore on the managed Postgres (Render/Neon setting).

## Payments (Razorpay)
- [x] Orders stored per dealer; verify is dealer-bound, constant-time signature compare, idempotent.
- [x] Webhook `POST /api/payment/webhook` (`order.paid`, `payment.captured`), HMAC verified, idempotent.
- [x] Each payment extends `paid_until` by 30 days; expiry enforced server-side (402 on writes).
- [ ] Razorpay Subscriptions (auto-debit/UPI AutoPay) instead of monthly one-off orders: later.

## Security checklist
- [x] secrets only in env vars (`.env.example` files, prod profile has no secrets; prod refuses the dev JWT secret)
- [x] input validated on the server on every route (Bean Validation + phone/GSTIN/HSN rules)
- [x] authorisation on every read and write, tested with a second dealer and with staff
- [x] rate limits on login and signup (in-memory: move to Redis if the API runs >1 instance)
- [x] webhooks verify signatures
- [x] uploads: none
- [x] no user data in URLs or logs (logs carry ids only; error bodies carry codes only)
- [x] security headers (nosniff, no-referrer, HSTS, frame deny); H2 console + Swagger off in prod
- [ ] dependencies audited: `npm audit` run in CI is recommended; Dependabot already on
- [ ] privacy policy listing processors (Razorpay, Render, Vercel, Postgres host)
