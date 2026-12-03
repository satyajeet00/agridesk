# Recon map: AgriDesk (web, mobile-first)

Scope: the whole AgriDesk app as it stands on `main` (112b044), mapped as the
baseline for a production-grade refinement. Not a clone of a third-party app:
the "original" column in `features.csv` is the bar set by comparable Indian
SMB ledger/billing products (Khatabook, Vyapar, myBillBook) plus what a paid
SaaS needs to be safe in production.
For: Satyajeet's own SaaS for agri-input dealers (fertilizer, seed, pesticide shops).
Date: 2026-12-03

## Sources

| # | source | URL / path | notes |
| --- | --- | --- | --- |
| 1 | own codebase | `agridesk-api/`, `agridesk-web/` | primary source; every row below is read from code |
| 2 | own HLD + ADRs | `docs/HLD.md`, `docs/adr/` | intended design, roadmap |
| 3 | Khatabook public site | https://khatabook.com | ledger, reminders, statement share (public marketing pages) |
| 4 | Vyapar public site | https://vyaparapp.in | GST invoicing, inventory, reports |
| 5 | myBillBook public site | https://mybillbook.in | GST billing, stock, party ledger |
| 6 | GST invoice rules | https://cbic-gst.gov.in | mandatory invoice fields: GSTIN, HSN, CGST/SGST split, serial no. |

## Core loop

A dealer bills a farmer in seconds (often partly on udhari), the credit lands
on that farmer's khata, and the dealer collects it later with a WhatsApp nudge.

## Screens

| ID | screen | route | purpose | key components | states seen (in code) |
| --- | --- | --- | --- | --- | --- |
| S01 | Landing | `/` | marketing, pricing, CTA | nav, hero, feature grid, pricing card | filled, mobile menu |
| S02 | Login | `/login` | sign in | form, toast | default, loading, error |
| S03 | Signup | `/signup` | create dealer + owner | form, language toggle | default, loading, 409 error |
| S04 | Dashboard | `/dashboard` | today at a glance | 4 stat cards, top debtors, recent bills | loading, empty, filled. **No error state** (fetch error = endless skeleton) |
| S05 | Farmers | `/dashboard/farmers` | farmer CRUD + search | table, dialog form, delete confirm | empty, filled, search-empty. **No farmer detail / statement** |
| S06 | Ledger | `/dashboard/ledger` | credit/payment entries | summary cards, filters, table, add dialog, WhatsApp reminder | empty, filled, filtered, load-more |
| S07 | Inventory | `/dashboard/inventory` | products + stock batches + expiry | product cards, add product, add stock dialogs | empty, filled, expiring alert. **No low-stock, no edit product** |
| S08 | Billing | `/dashboard/billing` | bill list + create + detail | table, multi-line bill dialog, detail dialog, PDF, WhatsApp | empty, filled. **No stock check, PDF lacks GST fields** |
| S09 | Settings | `/dashboard/settings` | shop profile, language, staff, subscription | form, staff table | filled. **Staff can see/do owner actions** |
| S10 | Upgrade | `/dashboard/upgrade` | Razorpay checkout | plan card, checkout | trial, expired, active, 503 not-configured |
| S11 | 404 / error | none | missing | none | **missing** |

## Flows

```
F01 Dealer signs up and lands in the app
    S01 -> S03 -> S04
    happy path clicks: 2 + 5 fields
    edge: email taken (handled), email left blank (500 on backend: email is nullable in DTO but unique not-null in users)

F02 Bill a farmer, part on credit   <- the core loop
    S08 -> "New bill" -> pick farmer -> pick product (auto batch + price) -> qty -> paid -> create
    happy path clicks: ~7
    edge: qty > batch stock (NOT checked; stock goes negative)
          product without a batch (stock never decremented)
          paid field left blank on a cash bill (sends 0 -> whole bill becomes udhari) <- data-corrupting UX bug
          two bills at once (bill number from COUNT -> duplicates; delete then create -> duplicate)

F03 Record a payment from a farmer
    S06 -> "Payment" -> pick farmer -> amount -> save
    happy path clicks: 5
    edge: payment > balance (allowed, balance goes negative silently)

F04 Remind a debtor on WhatsApp
    S06 -> reminder button -> wa.me opens
    happy path clicks: 1
    edge: phone with +91/0 prefix (partially handled), no shop name in message

F05 See one farmer's full khata / statement
    MISSING. No farmer detail screen; ledger has to be filtered by search.

F06 Add stock
    S07 -> product -> "Add stock" -> qty, cost, price, expiry -> save
    happy path clicks: 6

F07 Delete a bill (mistake correction)
    S08 -> trash -> confirm
    edge: credit reversed on farmer, but the linked ledger entry stays; deleting that entry later reverses it AGAIN -> wrong balance
          stock is NOT restored

F08 Subscribe
    S10 -> Razorpay -> verify -> plan=active (forever; no period end)
    edge: trial expiry is only a banner; backend never enforces it

F09 Owner adds staff
    S09 -> add staff -> name, email, password
    edge: staff can also add staff, delete bills, change GSTIN, pay (no role checks)
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary (green), outline, ghost, destructive | default, hover, disabled, loading text | all |
| Input / Label / Select | text, number, date, select | default, focus. **No inline error state** | forms |
| Stat card | red / green / blue / amber accent | loading skeleton | S04, S06 |
| Data table | farmers, bills, ledger | empty, filled, hover | S05, S06, S08 |
| Dialog | form, detail | open/close | S05-S09 |
| Delete confirm | single | open | S05-S09 |
| Toast | success, error | (generic messages, raw error codes never mapped) | all |
| Sidebar / mobile sheet nav | desktop, mobile | active route | dashboard shell |
| Trial banner | warning, expired | | dashboard shell |

## Inferred data model (from JPA entities, confidence: high)

```
Dealer      id, shopName, ownerName, phone, email, address, gstin, language, plan, trialEndsAt
User        id, name, email (unique), password (bcrypt), phone, role (owner|staff), dealer_id
Farmer      id, name, phone, village, crops, outstandingBalance (Double), dealer_id
Product     id, name, category, unit, hsnCode, gstRate (Double), dealer_id
StockBatch  id, batchNo, quantity, costPrice, sellingPrice, expiryDate, supplierName, product_id
Bill        id, billNo, totalAmount, paidAmount, creditAmount, gstAmount, method, status, farmer_id, dealer_id
BillItem    id, quantity, unitPrice, total, bill_id, product_id, batch_id
CreditEntry id, type (credit|payment), amount, note, billId (loose String, no FK), farmer_id, date
Expense     id, category, amount, note, date, dealer_id     (entity only, no API/UI)
```

Data-model problems: money in `Double`; no bill counter; no unique (dealer, billNo);
no indexes on dealer_id/date; schema by `ddl-auto: update` (no migrations); farmer
delete cascades bills and ledger (financial history destroyed).

## What cannot be cloned / out of scope

- Bank/UPI auto-reconciliation and payment links in farmer reminders (needs a PSP
  collect product and KYC per dealer): skip for now.
- WhatsApp Business API automated sends (needs Meta business verification):
  keep `wa.me` deep links.
- E-invoicing IRN (only above Rs 5 Cr turnover; not this market).
- Native Android app: roadmap says Capacitor later; out of scope here.

## Size

11 screens (1 missing), 9 flows, 9 entities. Hard parts: money correctness
(BigDecimal, atomic stock + ledger), GST-correct invoices, role and plan
enforcement, prod config (Flyway, Postgres, secrets). Size: **M** for full
production grade; this pass targets the must rows in `features.csv`.
