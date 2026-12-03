# Session summary: AgriDesk production-grade refinement

Date: 2026-12-03 · Branch: `refine/prod-grade` · Status: all work is local and **not committed yet**

## 1. Setup and analysis
- Cloned github.com/satyajeet00/agridesk into `~/Projects/agridesk` and created branch `refine/prod-grade`.
- **replica-recon:** mapped every screen, flow and data entity, and compared the app with Khatabook, Vyapar and myBillBook. Output: `replica/recon.md` and a 50-row feature matrix in `replica/features.csv`.
- **replica-architect:** planned the schema hardening, API changes and build order. Output: `replica/architecture.md`.

## 2. Backend (Spring Boot API)
**Money and stock**
- Money is stored exactly (BigDecimal, rounded to the paisa) instead of `Double`.
- Bill numbers come from a locked counter per dealer, so they never repeat, even when several bills are made at the same moment.
- Stock can't be oversold. Batches are used first-expiry-first, and expired batches can't be sold.
- Bills are **cancelled, not deleted**: the stock and the farmer's udhari are restored, and the bill number is kept.
- Invoices carry the full GST detail: CGST/SGST split, HSN codes and the shop's GSTIN.
- A farmer or product that already has history can't be deleted.
- A ledger entry that belongs to a bill can't be deleted on its own.

**Security and access**
- Owner and staff roles are enforced on the server. Staff can't delete records, cancel bills, change settings or add staff.
- A removed staff member loses access immediately.
- Login and signup are rate-limited. Email is case-insensitive, and phone numbers are checked and normalised to 10 digits.
- After the trial or plan ends, the app is read-only until payment; the server refuses writes with a 402 error.
- Razorpay: orders are tied to the dealer, verification is idempotent, and a signed webhook activates the plan. Each payment adds 30 days.
- Error responses carry only stable error codes, never internal messages. Security headers are on, and the H2 console and Swagger are off in production.

**Platform**
- Flyway database migrations, with schema validation everywhere.
- A production profile that refuses to start with the dev JWT secret.
- Health check endpoint (Spring Boot Actuator).
- Dockerfile, `render.yaml` and `.env.example` files.

**Verification**
- Backend tests went from 75 to 94, all passing.
- Ran against real PostgreSQL 16: 10 bills created at the same moment got 10 unique numbers, and overselling was refused.

## 3. Design (replica-design)
- Semantic design tokens for success, warning and danger states (paid, partial, udhari).
- Every text and background colour pair passes WCAG AA contrast.
- Buttons and inputs are at least 40px tall, and reduced-motion and print styles are in place.

## 4. Frontend screens (replica-build)
- **Shared pieces:** stable error codes mapped to friendly Hindi messages, IST date formatting, shared empty/error/loading states, a dealer context, and a subscription banner.
- **Dashboard:** 6 stats (including low stock), quick actions, and an error state with retry.
- **Farmers:** a new **statement page** with a running balance, print and a WhatsApp reminder.
- **Ledger:** entries linked to a bill are protected from deletion.
- **Billing:**
  - Item lines check available stock.
  - The cancel flow replaces delete.
  - A new **printable Tax Invoice** replaces jsPDF and supports Hindi text and the ₹ sign.
- **Inventory:** edit products, low-stock threshold and filter, expiring-stock card, margin hint.
- **Settings:** read-only view for staff, change password, GSTIN check, subscription status.
- **Upgrade page:** reliable Razorpay checkout, owner-only, and the option to pay ahead.
- **Login and signup:** labelled fields, inline errors, and an 8-character minimum password.
- **New pages:** 404 and error pages.
- **Bugs fixed:**
  - Dropdowns showed raw IDs instead of names.
  - The language setting was saved but never applied; the menu now switches.
- **Landing page:** moved to the design tokens, and removed claims the app can't back up (Android app, yearly plan, profit reports, backups).
- **Config:** Content Security Policy and other security headers; the unused `jspdf` dependency removed.

## 5. Testing (replica-test)
| Suite | Result |
| --- | --- |
| Backend JUnit + MockMvc | 94 / 94 pass |
| Deep production probes (`docs/deep-validation.py`, prod profile on Postgres) | 116 / 116 pass |
| Web lint + production build | clean |
| Playwright browser tests (real API) | 25 / 25 pass (incl. phone-width check) |
| PowerShell live-stack script (`docs/e2e-test.ps1`) | 56 / 56 pass |
| Demo seed script (`docs/seed-demo.ps1`) | runs (demo@agridesk.in / demo1234) |

The tests and scripts were updated for the new rules: cancel instead of delete, 10-digit phones, 8-character passwords, and PowerShell 7 compatibility.

## 5b. Deep production validation
Full report: `replica/validation-report.md`. **Verdict: go for hosting.** Four defects were found and fixed:
1. **Critical:** the farmer balance could lose updates when entries were saved at the same moment (₹40 instead of ₹250). Balance changes are now atomic SQL, and a regression test guards this.
2. **High:** the signup and login IP rate limits could be dodged with a forged `X-Forwarded-For`. The app now reads the proxy-appended IP.
3. **Medium:** gzip on JSON. The bills list went from 4 MB to 448 KB for a shop with 3,000 bills.
4. **Medium:** an N+1 query on the bills list. Batch fetching took it from 390 ms to about 105 ms.

## 6. Docs updated
- `README.md`: features, test counts, roadmap.
- `replica/features.csv`: all 37 must-haves done; 5 of 9 should-haves done and 3 partly done.
- `replica/backend.md`: backend checklist.
- `replica/build-log.md`: per-screen build log.

## 7. Still to do
1. **Commit the work and open a PR** (waiting for your go-ahead).
2. **Before live payments:** privacy, terms, refund and contact pages (Razorpay asks for them), and a manual password-reset process until forgot-password exists.
3. **Deploy:** create the Render, Vercel and Postgres projects, set the environment variables from the `.env.example` files, and add your Razorpay keys and webhook secret.
4. Turn on daily database backups on the managed Postgres.
5. Self-serve forgot-password (needs an email service such as Resend), account deletion, and a privacy policy.
6. **Optional:** a full English UI, Razorpay auto-renewing subscriptions, an expenses/profit report, offline (PWA) support.
