# Components: AgriDesk web

Tokens: `replica/design/tokens.json` -> `agridesk-web/src/app/globals.css` (Tailwind `bg-primary`,
`text-muted-foreground`, `bg-destructive-soft`, `text-warning`, ...). Screens use roles, never raw
`green-700` / `gray-400` hex classes. Minimum tap target 40px (buttons/inputs `h-10`).

Button (components/ui/button.tsx)
  variants  default (primary), outline, secondary, ghost, destructive (soft red), link
  sizes     sm 36, default 40, lg 44, icon 40 / icon-sm 36
  states    default, hover (primary-hover), focus-visible (3px ring/50), disabled (50%), loading (label changes + aria-busy)
  a11y      native <button>; icon-only buttons need aria-label

Input / Select / Textarea
  height    40; text-base on mobile (no iOS zoom), sm on md+
  states    default (border-input 3.6:1), focus (ring), invalid (aria-invalid -> destructive ring + FieldError text), disabled
  a11y      every input has a <Label htmlFor>; errors linked via aria-describedby

Money (components/money.tsx)
  variants  plain, udhari (destructive when > 0), advance (success when < 0), settled ("चुकता")
  rule      always formatINR(): Rs sign, en-IN grouping, 2dp only when paise exist; tabular-nums

StatCard (components/stat-card.tsx)
  parts     label (Hindi), sublabel (English), value, icon chip, optional href
  tones     danger, success, info, warning, neutral
  states    loading skeleton (loading.tsx), filled

StatusBadge
  bill      paid (success-soft), partial / udhari (warning-soft), cancelled (muted, line-through amount)
  stock     low (warning-soft), out (destructive-soft), expiring (warning-soft)

PageHeader       h1 + Hindi/English subtitle + right-aligned primary action
EmptyState       icon chip, title, hint, optional primary action
ErrorState       icon, friendly message from lib/errors.ts, "दोबारा कोशिश करें" retry button
DeleteConfirm    AlertDialog, destructive confirm, describes consequence (cancel vs delete wording)
Toast (sonner)   success / error; error text always from lib/errors.ts (never raw codes)
Nav              sidebar (desktop) + sheet (mobile), active = sidebar-accent; owner-only items hidden for staff
TrialBanner      warning (<= 5 days), expired (destructive) with upgrade CTA; driven by server subscriptionStatus

## Sidebar (redesign 2026-12-04, farm palette)

```
Sidebar (SidebarBody: desktop aside w-72 and phone slide-out w-80 share one component)
  parts     logo (lg, with बीजांक) · shop card · 2 action buttons · grouped nav · settings · user card
  shop card initial avatar (sidebar-active bg), shop name (truncate + title), plan chip:
            active = sage tint · trial / ≤5 days = wheat · expired = danger
  actions   "नया बिल" primary (sidebar-primary, 48px, bold) · "पैसे मिले" outline (white/20), both icon + word
  nav       groups दुकान (Dashboard, Billing, Stock) and हिसाब (Farmers, Credit ledger); label 12px caps sage
  item      48px min height, 15px text, icon 20px always with a word
            default on-sidebar/85 · hover white/8 · active sidebar-active pill (cream) + 4px wheat edge bar,
            icon stroke 2.4 · focus-visible 2px sidebar-ring
  badge     Stock only: low + expiring count, wheat bg / on-wheat text, sr-only "N items need attention";
            refreshed at most once a minute on navigation; hidden at 0 or on error
  footer    settings item · user card (initials, full name, owner/staff, language switch full width,
            labelled sign-out button)
  texture   FieldRows pattern at sidebar-primary/10 + soft glow, decorative (aria-hidden)
  a11y      <nav aria-label>, aria-current="page", every control a real link/button, keyboard order top→bottom
  tokens    sidebar, sidebar-active(+foreground), wheat(+foreground), sidebar-muted (sage), sidebar-primary
```
