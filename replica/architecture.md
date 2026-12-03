# Architecture: AgriDesk production hardening

Input: `replica/recon.md`, `replica/features.csv`. The stack is fixed; this plan
changes the data layer, the rules around money, and the API surface.

## Stack (unchanged, with additions)

| layer | choice | why |
| --- | --- | --- |
| web | Next.js 16 App Router + TS, Tailwind 4, shadcn/Base UI | already built, deploys to Vercel |
| api | Spring Boot 3.3 + Java 17, Spring Security JWT | already built, 58 tests |
| database | Postgres 16 (prod), H2 in PostgreSQL mode (dev/test) | ADR-0004 |
| migrations | **Flyway (new)**, `ddl-auto: validate` | schema changes become reviewed, repeatable SQL |
| payments | Razorpay Orders + HMAC verify, **payments table (new)** | India/UPI; the table makes verify idempotent and dealer-bound |
| health | **spring-boot-starter-actuator (new)**, health only | uptime monitor + Render health check |
| hosting | Render (Docker) for api, Vercel for web, Neon/Render Postgres | roadmap |

## Schema decisions

- IDs stay `varchar(36)` UUID strings (keeps the API and the frontend unchanged).
- **Money: `numeric(12,2)` mapped to `BigDecimal`**, rounded HALF_UP to paise on
  every calculation. Quantities `numeric(12,3)`. The JSON stays a number.
  (Integer paise was considered; BigDecimal avoids an API break for the web app.)
- Every tenant table carries `dealer_id` or reaches it through one FK; every
  repository query takes `dealerId` (data-layer checks, ADR-0002). No RLS.
- Times: `timestamp with time zone`, UTC. Business-day boundaries (today's
  sales, this month) are computed in `Asia/Kolkata` (`agridesk.business-zone`).
- Status fields get `check` constraints.
- **Bill numbers:** `dealers.next_bill_seq`, incremented under a row lock
  (`SELECT ... FOR UPDATE` via `@Lock(PESSIMISTIC_WRITE)`), plus
  `unique (dealer_id, bill_no)`. Cancelled bills keep their number (GST rule:
  invoice serials must not be reused).
- **Bills are cancelled, not deleted.** `status in ('paid','partial','cancelled')`.
  Cancelling restores stock and deletes the bill's own credit entry, reversing
  the farmer balance exactly once.
- `bill_items` snapshot `gst_rate`, `gst_amount`, `hsn_code` so old invoices do
  not change when a product is edited. `bills` gets `subtotal`, `cgst`, `sgst`.
  Intra-state supply assumed (CGST = SGST = GST/2); IGST is out of scope (see bite list).
- `credit_entries.bill_id` becomes a real FK (`on delete set null`) and an entry
  with a bill cannot be deleted directly (409 `entry_linked_to_bill`).
- Farmers with bills or ledger entries cannot be deleted (409 `farmer_has_history`).
- `products.low_stock_threshold numeric(12,3) null`.
- `dealers.paid_until timestamptz null`: Razorpay verify extends it by 30 days.
- `payments(id, dealer_id, razorpay_order_id unique, razorpay_payment_id, amount_paise, status, created_at)`.
- Indexes on every `dealer_id`, `farmer_id`, `product_id`, `bill_id`, plus
  `(dealer_id, created_at)` on bills and `(farmer_id, date)` on credit entries.
- `users.email` stored lower-cased; unique.

SQL: `agridesk-api/src/main/resources/db/migration/V1__baseline.sql`.

## API changes

| method path | does | who | flow |
| --- | --- | --- | --- |
| POST /api/auth/login | + per-IP/email rate limit (10 per 15 min) → 429 | public | F01 |
| POST /api/auth/signup | email required + lower-cased, phone validated | public | F01 |
| GET /api/farmers/{id} | one farmer | owner, staff | F05 |
| GET /api/farmers/{id}/statement | ledger entries oldest→newest with running balance | owner, staff | F05 |
| DELETE /api/farmers/{id} | 409 if history | **owner** | |
| PUT /api/products/{id} | edit name/category/unit/HSN/GST/low-stock | owner, staff | |
| DELETE /api/products/{id} | 409 if billed (checked before delete) | **owner** | |
| POST /api/bills | stock check (409 `insufficient_stock`), FIFO batch pick when no batch given, paid capped at total, BigDecimal GST split | owner, staff | F02 |
| GET /api/bills/{id} | one bill (for invoice) | owner, staff | F02 |
| DELETE /api/bills/{id} | **cancel**: status=cancelled, restore stock, remove its credit entry | **owner** | F07 |
| DELETE /api/ledger/{id} | 409 if linked to a bill | **owner** | |
| PUT /api/settings/dealer, staff POST/DELETE | GSTIN validated | **owner** | F09 |
| POST /api/payment/create-order, /verify | order stored, verify bound to dealer + idempotent, sets `paid_until` | **owner** | F08 |
| GET /api/dashboard | + `lowStock`, IST day/month, excludes cancelled | owner, staff | |
| GET /actuator/health | liveness | public | |

Plan gate: every mutating `/api/**` call except auth and payment returns
**402 `subscription_expired`** when the trial has ended and `paid_until` is past.
Reads keep working ("your data is safe").

Revoked staff: the JWT filter rejects tokens whose user no longer exists.

## Parts that bite

- **Race conditions**: bill number (row lock), stock decrement (same transaction
  as the dealer lock, so bills for one dealer serialize: fine at shop scale).
- **Idempotency**: Razorpay verify can be retried by the browser; `payments`
  row status makes the second call a no-op.
- **Time zones**: server runs UTC on Render; dashboards use IST.
- **Multi-tenancy**: every new query takes `dealerId`; new tests extend
  `MultiTenantIsolationTest`.
- **Rate limits**: login limiter is in-memory, fine for one instance; move to
  Redis/Bucket4j if the API scales out.
- **GST**: IGST for inter-state sales and round-off to the rupee are not modelled.
- **Lists** are unpaginated; fine below a few thousand bills per dealer.

## Build order

1. Platform: Flyway V1, BigDecimal entities, prod profile, actuator, error handler, Dockerfile.
2. Money correctness (F02/F07): bill counter, stock checks, FIFO, cancel, GST split.
3. Guards: roles, plan gate, revoked tokens, rate limit, validation, delete rules.
4. New reads: farmer detail + statement, bill by id, product edit, dashboard low stock.
5. Web: farmer statement screen (S12), invoice PDF with GST fields, paid-amount
   default, error/404 pages, error-code → Hindi message map, low stock UI,
   role-aware actions, cancelled bills.
6. Tests: backend unit/integration for every rule above; Playwright updated.
