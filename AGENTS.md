# KickZone — Agent Context

This file gives future coding agents the full working context for this repository. Read it before making changes.

## Project overview

KickZone is a **frontend-only demo website** for an outdoor football turf booking business in Mirpur, Dhaka.

- Public site: marketing pages, booking flow, booking lookup, gallery, facilities, pricing, contact.
- Admin panel: an owner-facing demo workspace with mock data stored in `localStorage`.
- There is **no backend, database, SMS, OTP, WhatsApp API, or real payment verification** anywhere in this repo.

## Stack

- **Next.js 15 (App Router)** + **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **lucide-react** icons
- No UI component library (no shadcn/Radix)
- No test framework beyond Node’s built-in test runner

## Commands

```bash
npm run dev         # Next.js dev server on port 3000
npm run build       # Production build (static export)
npm run start       # Serve the exported build
npm run lint        # ESLint across the repo
npm run typecheck   # TypeScript only, no emit
npm test            # Pricing engine unit tests
```

Notes:
- `npm test` uses Node’s built-in TypeScript stripping and requires **Node 22.6+**.
- `npm run build` and the app itself support Node 20.9+.
- `npm run lint` currently reports errors inside `.opencode/skills/**` scripts. These are pre-existing and unrelated to the app code. For admin-only work, use `npx eslint src`.

## Repository structure

```text
src/
  app/
    (public)/         Public website routes
      page.tsx        Home
      book/           Booking flow
      find-booking/   Booking lookup
      pricing/        Public pricing
      facilities/
      gallery/
      contact/
      layout.tsx
    admin/
      layout.tsx      Admin-only layout, imports admin.css
      admin.css       Scoped admin theme (light + dark tokens)
      login/page.tsx  Fake admin login
      page.tsx        Redirects to /admin/pending
      (dashboard)/    Authenticated admin workspace
        layout.tsx    Guard + AdminShell + ToastProvider
        pending/       Pending payments
        bookings/     All bookings
        regular/      Regular bookings
        slots/        Slot schedule + availability
        pricing/      Pricing & discounts
        reports/      Reports + charts
        activity-log/ Append-only activity log
        settings/     Demo settings forms
  admin/
    components/       AdminShell, modals, drawers, primitives
    data/             Mock data, mock API, pricing engine data
    utils/            Auth, formatting, CSV, pricing engine
  components/         Shared public components (booking, layout, etc.)
  config/kickzone.ts  Public business data (phone, prices, etc.)
  lib/                Public helpers (booking, WhatsApp, find-booking)
```

## Admin demo auth

- Fake login only, stored in `localStorage` under `kz_admin_auth_v1`.
- Demo credentials:
  - Username: `admin`
  - Password: `kickzone123`
- The admin layout guard redirects unauthenticated visits to `/admin/login`.
- Do **not** add real auth, OTP, SMS, or backend integration unless the user explicitly asks.

## Admin data model

All admin data is mocked and stored in `localStorage`:

- `kz_admin_mock_db_v1` — bookings, settings, slot config, blocks
- `kz_admin_pricing_v1` — pricing groups, campaigns, overrides
- `kz_admin_activity_log_v1` — append-only activity log
- `kz_admin_auth_v1` — fake session
- `kz_admin_theme` — `light` / `dark`

Pricing calculations live in `src/admin/utils/pricing.ts` and are covered by unit tests in `src/admin/utils/pricing.test.mjs`.

### Pricing priority

```text
single-slot override → day override → active campaign → base price
```

- Campaigns and overrides use flat BDT discounts.
- Percentages are always derived, never entered manually.
- Dates use the Asia/Dhaka calendar.
- A night slot that crosses midnight belongs to its start date.

## Current admin feature state

- **Pending Payments** — screenshot lightbox, duplicate TrxID warning, hold countdown, approve/reject with required rejection reason, copy-ready customer messages.
- **All Bookings** — search and filters, pagination, manual booking, details drawer, cancellation with reason.
- **Regular Bookings** — weekly team cards, due summary, payment tracking, edit, skip a week, end with reason.
- **Slot Management** — day navigation, available/booked/pending/regular/blocked tiles, block/unblock slot, block full day, and schedule-only setup (opening/closing times and slot duration). Pricing, campaigns, and overrides live in Pricing & Discounts.
- **Pricing & Discounts** — morning/night base prices, date-range campaigns, whole-day and single-slot overrides, no-discount and custom-price overrides, 7-day price calendar, per-slot preview.
- **Reports** — day/month/year/custom periods, income and booking summaries, breakdown table, CSS bar charts, print, CSV export.
- **Activity Log** — read-only and append-only.
- **Settings** — turf info, bKash details, booking rules, admin accounts, message templates, fake password-change form.
- **Theme** — light/dark toggle stored under `kz_admin_theme`.

## Admin visual system (current)

The admin panel uses a scoped theme defined in `src/app/admin/admin.css`. Public pages keep their own dark neon sports styling and must not be affected by admin changes.

### Style direction
- Modern professional dashboard.
- Neutral slate surfaces with one emerald accent.
- Subtle glass panels on the header, sidebar, and bottom nav.
- Clean 8px spacing rhythm (16 / 24 / 32 / 48).
- Cards use 16px radius, soft shadows, and equal heights in a row.
- Buttons, inputs, selects, tables, modals, drawers, toasts, skeletons, and empty states share one visual language.
- Typography uses Inter (already loaded) with a tighter hierarchy and tabular numbers for stats.

### Light mode tokens
- Background: `#F5F7FA`
- Surface: `#FFFFFF`
- Muted surface: `#F8FAFC`
- Border: `#E2E8F0`
- Strong border: `#CBD5E1`
- Text: `#0F172A`
- Muted text: `#64748B`
- Faint text: `#94A3B8`
- Accent: `#047857`
- Accent hover: `#065F46`
- Soft accent: `#D1FAE5`
- Danger: `#B91C1C`

### Dark mode tokens
- Background: `#0F172A`
- Surface: `#1B2336`
- Muted surface: `#172033`
- Border: `#334155`
- Strong border: `#475569`
- Text: `#F8FAFC`
- Muted text: `#94A3B8`
- Faint text: `#64748B`
- Accent: `#22C55E`
- Accent hover: `#16A34A`
- Danger: `#EF4444`

## Hard rules for admin changes

1. **Do not change content** — text, labels, headings, menu items, data, or images.
2. **Do not change functionality** — logic, API calls, routes, auth, permissions, state, validation, or form actions.
3. **Do not touch anything outside the admin panel** unless the user explicitly asks.
4. **Do not add new UI libraries** without asking.
5. **Keep class names, IDs, and attributes that JavaScript or tests depend on.**
6. **Do not commit, push, or deploy without explicit approval.**
7. **Activity Log must stay read-only and append-only.**
8. **Pending approve/reject and single-slot unblock must keep their confirmation dialogs.**
9. **Pricing & Discounts is the only admin pricing workspace.** Slot Management is schedule and availability only.
10. **Keep dark mode working.** Verify both themes after any admin visual change.

## Verification workflow

Before finishing any admin change:

1. Run:
   ```bash
   npm test
   npm run typecheck
   npx eslint src
   npm run build
   ```
2. Browser-check all admin pages at **390px, 768px, and 1440px**:
   - No horizontal overflow
   - No console errors
   - Navigation still works
   - Buttons/forms/modals still work
3. Verify dark mode still renders correctly.
4. Restore `tsconfig.tsbuildinfo` after running `next build` if it becomes modified:
   ```bash
   git restore -- tsconfig.tsbuildinfo
   ```
5. Confirm the working diff only contains the intended changes.

## Known caveats

- `npm run lint` reports errors from the bundled `.opencode/skills/**` scripts. These are pre-existing and unrelated to the app. Use `npx eslint src` for app code.
- The dev server on port 3000 occasionally serves stale chunks after large CSS or layout changes. If pages render only the brand mark, restart the dev server.
- The exported build is static. All admin data is browser-only and resets when site data is cleared.

## Current uncommitted state

- The admin visual redesign (slate + emerald theme, glass header/sidebar, polished primitives) is applied but **not committed**.
- No other functional changes are pending.
- Do not push or deploy without explicit user approval.

## Where to look first

- Admin theme and component styles: `src/app/admin/admin.css`
- Admin shell/layout: `src/admin/components/layout/AdminShell.tsx`
- Shared admin primitives: `src/admin/components/ui/Primitives.tsx`
- Pricing engine: `src/admin/utils/pricing.ts`
- Pricing tests: `src/admin/utils/pricing.test.mjs`
- Mock data/API: `src/admin/data/mockApi.ts`, `src/admin/data/pricingMock.ts`
- Public site config: `src/config/kickzone.ts`
