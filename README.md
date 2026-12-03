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
npm run build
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
  app/                 Pages and metadata
    book/              Booking flow
    contact/           Contact and map
    facilities/        Facility details
    gallery/           Photo gallery and lightbox
    pricing/           Rates and daily slot chart
  components/
    booking/           Date, slot, details, review, send flow
    gallery/           Accessible image lightbox
    home/              Home page sections
    layout/            Header, footer, WhatsApp button
    ui/                Shared UI pieces
  config/              Business details, pricing, facilities, gallery
  lib/
    booking/           Availability, validation, and pricing helpers
    whatsapp.ts        WhatsApp link builder
  types/               Shared TypeScript types
public/                 Venue photography and logo
```

Business details, phone number, WhatsApp number, prices, timetable, facilities, and gallery content are centralised in `src/config/kickzone.ts`.

---

## Deployment

### Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `out`
- Node.js version: 20.9 or newer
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
