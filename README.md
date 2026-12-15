<div align="center">

# KICK-ZONE

### Own the pitch. Your game. Your team. Your zone.

The official website for **Kick-Zone**, an outdoor football turf in Mirpur 12, Dhaka.

[**Visit the live site ↗**](https://kickzone-2sm.pages.dev/)

[![Cloudflare Pages](https://img.shields.io/badge/Hosted%20on-Cloudflare%20Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![Next.js](https://img.shields.io/badge/Next.js-15-111827?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)

</div>

---

## Overview

Kick-Zone is a 90-minute outdoor football turf in Mirpur 12, Dhaka. This website helps players and teams:

- Check the daily 14-slot timetable and day/night pricing.
- Browse the pitch, facilities, and gallery.
- Prepare a booking request and send it directly to Kick-Zone on WhatsApp.
- Call, message, or find the venue on the map.

The site is a static Next.js export hosted on Cloudflare Pages. Booking requests are not stored on the website: the visitor sends the prepared request through WhatsApp, and the Kick-Zone team confirms availability and payment directly.

---

## Booking flow

1. Choose a date from the Dhaka calendar.
2. Select a preferred 90-minute slot.
3. Enter name, phone, and optional team details.
4. Review the request.
5. Send the pre-filled message to Kick-Zone on WhatsApp.

A slot is confirmed only after Kick-Zone replies on WhatsApp.

---

## Pricing

| Session | Rate | Window |
| --- | ---: | --- |
| Day | ৳2,500 | Slots 1–7 |
| Night | ৳4,000 | Slots 8–14 |
| Duration | 90 minutes | Fixed for every session |

The venue is open daily from 6:00 AM to 3:30 AM. Slots 12–14 run past midnight.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, static export) |
| UI | React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Animation | Framer Motion |
| Icons | Lucide React |
| Hosting | Cloudflare Pages |
| Booking channel | WhatsApp deep links |

---

## Run locally

### Requirements

- Node.js 20.9 or newer
- npm
- Node.js 22.6 or newer for `npm test` (the pricing tests use Node's built-in TypeScript type stripping)

### Setup

```bash
git clone https://github.com/r-akib-77/kickzone.git
cd kickzone
npm ci
npm run dev
```

Open the local URL printed by Next.js.

### Production build

```bash
npm run build
```

The static site is written to `out/`.

To preview the built site locally:

```bash
npm start
```

### Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The pricing test command uses Node's built-in TypeScript runner, so it requires Node.js 22.6 or newer. The app and production build support Node.js 20.9 or newer.

---

## Admin panel (frontend demo)

The owner-facing admin panel lives at `/admin`. It is a **frontend-only demo** built with mock data. There is no backend, database, SMS, OTP, WhatsApp API or real payment verification in this repository. Everything is stored in the browser's `localStorage`, so the demo works offline and on a static host.

### Open the admin panel

```bash
npm run dev
```

Then visit [http://localhost:3000/admin](http://localhost:3000/admin).

Demo login:

```text
Username: admin
Password: kickzone123
```

The session is fake and stored in `localStorage` under `kz_admin_auth_v1`. Use the logout button in the top bar or mobile drawer, or clear site data, to sign out.

### What is included

- **Pending Payments** — screenshot lightbox, duplicate TrxID warning, hold countdown, approve/reject with a required rejection reason, and copy-ready customer messages.
- **All Bookings** — search and date/status filters, pagination, manual booking, details drawer, activity log, and cancellation with a reason.
- **Regular Bookings** — weekly team cards, due summary, payment tracking, edit, skip a week, and end a booking with a reason.
- **Slot Management** — day navigation, available/booked/pending/regular/blocked tiles, block or unblock a slot, block a full day, and slot schedule setup for opening/closing times and slot duration. Prices, campaigns, and overrides live in Pricing & Discounts.
- **Pricing & Discounts** — morning/night base prices, date-range campaigns with flat BDT discounts, whole-day and single-slot overrides, no-discount and custom-price overrides, a 7-day price calendar, and a per-slot preview. Percentages are derived automatically, and all screens use the same `getFinalPrice` engine.
- **Reports** — day/month/year/custom periods, income and booking summaries, breakdown table, CSS bar charts, print, and CSV export. PDF is a placeholder that points to Print → Save as PDF.
- **Settings** — turf information, bKash details, booking rules, admin accounts, message templates, and a fake password-change form.
- **Theme** — light and dark mode toggle in the top bar, saved under `kz_admin_theme`.

The admin layout is protected by a client-side guard. Visiting any `/admin/*` page without the demo session redirects to `/admin/login`.

### Replace the mock data

All demo data and placeholder API functions are isolated in:

```text
src/admin/data/mockData.ts     Seed data and timestamps
src/admin/data/mockApi.ts      Async placeholder API functions
src/admin/data/types.ts        Shared data models
src/admin/data/pricingMock.ts  Pricing seed data and mock pricing actions
src/admin/data/pricingTypes.ts Pricing data models
```

The UI calls async functions such as `getBookings()`, `approveBooking(id)`, `getSlotsForDate(date)`, `blockSlot(...)`, `saveSettings(...)`, `getPricingState()`, `saveBasePrices(...)`, `saveCampaign(...)`, and `saveOverride(...)`. To connect a real backend, replace the bodies of those functions in `src/admin/data/mockApi.ts` and `src/admin/data/pricingMock.ts`; the pages and components do not need to change. Use `src/admin/data/types.ts` and `src/admin/data/pricingTypes.ts` as the API contracts.

### Pricing & Discounts demo

The Pricing & Discounts area is the admin's single pricing workspace. It stores its state under `kz_admin_pricing_v1` and does not change confirmed booking amounts. Slot Management only controls the daily schedule and availability.

The price priority is:

```text
single-slot override → day override → active campaign → base price
```

Campaigns and overrides use flat BDT discounts; percentages are always derived from the current base price. Dates use the `Asia/Dhaka` calendar, and a night slot that crosses midnight belongs to its start date. The pure calculation lives in `src/admin/utils/pricing.ts` and is covered by unit tests:

```bash
npm test
```

To reset the demo, clear these browser keys:

```text
kz_admin_mock_db_v1
kz_admin_pricing_v1
kz_admin_activity_log_v1
kz_admin_auth_v1
kz_admin_theme
```

Payment screenshots are mock SVGs in `public/admin/`. Replace them with real files when connecting the backend.

### Admin folder structure

```text
src/app/admin/                 Admin routes and admin-only CSS
src/admin/components/          Layout, UI, bookings, pending, regular and pricing pieces
src/admin/data/                Types, seed data and the swappable mock APIs
src/admin/utils/               Auth, formatting, CSV helpers and the pricing engine/tests
```

---

## Environment variables

The site works without any environment variables. The optional `NEXT_PUBLIC_SITE_URL` variable overrides the canonical URL used for metadata and structured data.

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

The default is `https://kickzone-2sm.pages.dev`.

---

## Project structure

```text
src/
  app/
    (public)/          Public website routes (home, booking, contact, etc.)
    admin/             Owner admin panel routes and admin-only CSS
  admin/               Admin components, mock data, and helpers
  components/
    booking/           Date, slot, details, review, send flow
    find-booking/      Booking lookup and OTP demo flow
    gallery/           Accessible image lightbox
    home/              Home page sections
    layout/            Header, footer, WhatsApp button
    ui/                Shared UI pieces
  config/              Business details, pricing, facilities, gallery
  lib/
    booking/           Availability, validation, and pricing helpers
    find-booking/      Booking search helpers
    whatsapp.ts        WhatsApp link builder
  types/               Shared TypeScript types
public/                 Venue photography, logo, and admin mock screenshots
```

Business details, phone number, WhatsApp number, prices, timetable, facilities, and gallery content are centralised in `src/config/kickzone.ts`.

---

## Deployment

### Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `out`
- Node.js version: 20.9 or newer (build); 22.6 or newer for `npm test`
- Optional environment variable: `NEXT_PUBLIC_SITE_URL`

The project uses `output: "export"` and `trailingSlash: true` in `next.config.ts`, so every route is emitted as a static `index.html` under `out/`.

### Other static hosts

Upload the contents of `out/` to any static host. No Node.js server is required at runtime.

---

## Contact

**Kick-Zone**

Block-M, Plot-7, Eastern Housing Phase-2, Pallabi, Mirpur-12, Dhaka

- Phone / WhatsApp: 01973-613818
- Facebook: https://www.facebook.com/kickzonemirpur
- Instagram: https://www.instagram.com/Kz.Kickzone
- Live site: https://kickzone-2sm.pages.dev/

---

## Asset and brand usage

The Kick-Zone name, logo, photography, and other creative assets belong to their respective owners. Obtain permission before reusing them.
