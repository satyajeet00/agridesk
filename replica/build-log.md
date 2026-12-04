# Build log: AgriDesk prod-grade refinement (branch `refine/prod-grade`)

| ID | Screen | Date | Status | Notes |
| --- | --- | --- | --- | --- |
| S01 | Landing | 2026-12-03 | done | Colours moved to tokens; removed claims the app can't back (Android app, annual plan, "monthly profit", backups). |
| S02 | Signup | 2026-12-03 | done | Labelled fields, inline errors, 8+ char password, phone normalisation, redirect if signed in. |
| S03 | Login | 2026-12-03 | done | Inline error (role=alert), show/hide password with label. No self-serve password reset yet (needs email provider). |
| S04 | Dashboard | 2026-12-03 | done | 6 stats incl. low stock, IST, error + retry. |
| S05 | Farmers | 2026-12-03 | done | Owner-only delete (409 with history), WhatsApp reminder. |
| S06 | Ledger | 2026-12-03 | done | Bill-linked entries can't be deleted alone. |
| S07 | Inventory | 2026-12-03 | done | Edit product, low-stock threshold + filter (`?filter=low`), expiry card, margin hint, expiry sent as end-of-day IST. |
| S08 | Billing + invoice | 2026-12-03 | done | Stock-aware lines, FIFO, cancel instead of delete, printable Tax Invoice. |
| S09 | Settings | 2026-12-03 | done | Staff read-only view, change password, GSTIN check, subscription status. |
| S10 | Upgrade | 2026-12-03 | done | Lazy Razorpay load, dismiss/failure handling, owner-only, pay-ahead while active. |
| S12 | Farmer statement | 2026-12-03 | done | Running balance, print, reminders. |
| — | 404 / error | 2026-12-03 | done | |

Harder than expected
- Base UI `Select` shows the raw value (a UUID) in the trigger unless `items` is passed; fixed on every select.
- Language toggle had been saved but never applied; the nav now switches. Page content is still Hindi-first (partial).

Verification: `npm run lint` clean, `npm run build` OK, 24/24 Playwright against the real API, 93/93 backend tests.
Not done: screenshots for replica-diff. `docs/e2e-test.ps1` 56/56 and `docs/seed-demo.ps1` run OK on PowerShell 7.

## 2026-12-03: mobile pass
Checked every screen at phone width (Pixel 5, 393px). On Farmers, Billing, Ledger and the statement, the amount and action columns were cut off; on Inventory the cards overflowed.
Fix: on phones, secondary columns move under the name (phone, village, bill no., date), the amount stays in view, rare actions (edit/delete farmer, print bill) move to the detail screen, and the date filters get labels.
New test: `tests-e2e/mobile.spec.ts` fails if any page or table is wider than a phone. Suite: 25/25.

## 2026-12-03: deep production validation
Ran the prod profile on Postgres 16 with the production web build.
Results: JUnit 94/94, `docs/deep-validation.py` 116/116, Playwright 25/25, `docs/e2e-test.ps1` 56/56.
Fixed:
- a lost-update race on the farmer balance (atomic `adjustBalance` plus `ConcurrentBalanceTest`)
- `X-Forwarded-For` spoofing of the rate limits (`forward-headers-strategy: native`)
- gzip on JSON
- N+1 on the bills list (`default_batch_fetch_size`)

Harder than expected: the atomic update skips Hibernate's in-memory copy, and `refresh()` cascades into the ledger collections and brings back just-deleted entries. Solved by reading back only the balance column. Report: `replica/validation-report.md`.

## 2026-12-03: Hindi, Marathi and English
- Every screen, toast, error message, the invoice and the WhatsApp texts now come from typed dictionaries in `agridesk-web/src/i18n/messages/`. Hindi is unchanged; English and Marathi were added.
- There is a हि · म · EN switch on the landing, login and signup pages, in the sidebar and in the phone header. The choice is per phone (localStorage).
- Settings → language is the shop default. It is used on new phones and staff logins, and is also applied on the phone that saved it.
- Server: Flyway `V2__marathi_language.sql`, and validation now accepts `mr`.
- GST terms (GSTIN, HSN, CGST/SGST, Taxable) stay in English on invoices in every language.
- Removed the landing claim "thousands of dealers already use AgriDesk".
- Tests: JUnit 95/95, Playwright 28/28 (new `i18n.spec.ts`), lint clean.
- To do: have a native speaker review the Marathi.

## 2026-12-03 — Brand, landing, login, owner-only sales
- New logo (seedling out of an open account book), drawn in-house as SVG: `components/dashboard/brand.tsx` (`BrandMark`, `Logo`), favicon `app/icon.svg`; default favicon.ico removed.
- Login/signup: dark brand panel with field-row pattern and product glimpse cards; phones get a green header band with the form card overlapping it.
- Landing rebuilt: split hero with phone preview, register-vs-AgriDesk comparison, 3 steps, features, pricing, FAQ (5), CTA. All copy in hi/en/mr.
- Today's / this month's sales are owner-only: API returns null for staff (`DashboardControllerTest.salesTotals_areOwnerOnly`), dashboard hides the cards.
- Caught by E2E: form column covered the desktop language switcher (fixed with z-index).
- Backend 96/96, Playwright 28/28.

## 2026-12-04 — Renamed AgriDesk → Beejaank (बीजांक)
- Name research: `reports/Agri dealer app name research.md` (one level up, in ~/Projects). "AgriDesk" clashed with a same-niche product.
- Wordmark "Beej|aank" (seed | figures), Devanagari बीजांक under the large logo; page title, landing, invoices, WhatsApp texts, Razorpay checkout name, README, docs, OpenAPI title.
- Internal identifiers unchanged on purpose: Java package `com.agridesk`, folder/repo names, DB names, localStorage keys.

## 2026-12-04 — Sidebar redesign + farm palette
- Tokens: paper-cream background, soil-brown muted text, wheat gold (+soft), sage sidebar text, cream active pill. contrast.py: 29 pairs, 0 AA failures.
- Sidebar (shared desktop/phone): logo with बीजांक, shop card with plan chip, two big actions (नया बिल in wheat gold, पैसे मिले), groups दुकान/हिसाब, 48px items, Stock badge (low + expiring), settings + user card with language switch and labelled sign-out, field-row texture. Spec in replica/design/components.md.
- Found while checking screenshots: short screens hid the second menu group (fixed: whole menu scrolls); wider sidebar truncated dashboard amounts (fixed: container-query font sizes, no truncation).
- Dashboard "take payment" wording aligned to पैसे मिले. Playwright 28/28.

## 2026-12-04 — Go-live prep for the first customer
- Admin ops (off unless ADMIN_TOKEN ≥ 32 chars; wrong/missing token → 404): extend plan by N days (manual UPI payment), reset password. `ops/admin.sh paid|reset`. Tests: AdminOpsTest (4).
- `ops/backup.sh`: pg_dump of the live DB to ~/beejaank-backups (keeps 30). Not yet run: pg_dump not installed locally.
- render.yaml now targets Neon (DATABASE_URL/USERNAME/PASSWORD entered in Render), generates JWT_SECRET and ADMIN_TOKEN, pool 5.
- /privacy and /terms (English, DPDP Act 2023 framing; placeholders for operator name, email, city in app/(legal)/legal.tsx); linked from footer and signup.
- Backend 100/100, Playwright 28/28.
