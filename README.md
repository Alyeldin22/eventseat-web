# EventSeat Web

[![CI](https://github.com/Alyeldin22/eventseat-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Alyeldin22/eventseat-web/actions/workflows/ci.yml)

Angular front end for **EventSeat**, an event-ticketing platform with interactive seat maps that update live, fair seat holds, smart pricing and QR tickets. Fully bilingual: **English and Arabic with complete right-to-left (RTL) layout**. The API lives in [eventseat-api](https://github.com/Alyeldin22/eventseat-api).

Built in 7 daily steps. Roadmap, architecture and deployment: [ROADMAP.md](https://github.com/Alyeldin22/eventseat-api/blob/main/ROADMAP.md) · [ARCHITECTURE.md](https://github.com/Alyeldin22/eventseat-api/blob/main/docs/ARCHITECTURE.md) · [DEPLOYMENT.md](https://github.com/Alyeldin22/eventseat-api/blob/main/docs/DEPLOYMENT.md) · API reference at `/api/docs` on the API.

## Tech stack

Angular 20 (standalone components, Signals, OnPush everywhere) · RxJS · Angular Router (lazy features) · Socket.io client · Tailwind CSS v4 · Transloco · Karma + Jasmine · Docker (nginx) · Vercel · GitHub Actions

## Getting started

```bash
nvm use        # Node 22
npm install
npm start      # http://localhost:4200 - expects the API on http://localhost:4000
```

### Docker

```bash
docker build -t eventseat-web .
docker run -p 8080:8080 -e API_UPSTREAM=http://host.docker.internal:4000 eventseat-web
```

The image builds the app and serves it from unprivileged nginx (`nginx/default.conf.template`): hashed files are cached for a year, `index.html` and translations are revalidated, unknown paths fall back to `index.html`, security headers are set, and `/api` (REST and Socket.io, with WebSocket upgrades) is proxied to `API_UPSTREAM`, so the app and the API share one origin. The whole stack (MongoDB, API, web) runs with `docker compose` from [eventseat-api](https://github.com/Alyeldin22/eventseat-api#or-run-the-whole-stack-with-docker).

### Deploying to Vercel

`vercel.json` sets the build, the output directory (`dist/eventseat-web/browser`), the SPA fallback, security headers and a rewrite of `/api/*` to the API: replace `https://api.eventseat.example` with your API's URL. Vercel rewrites do not carry WebSocket upgrades, so the Socket.io client tries WebSocket first and falls back to long-polling (`tryAllTransports`). For WebSockets end to end, serve the API on a sibling subdomain and point `apiBaseUrl` in `src/environments/environment.ts` at it; see [DEPLOYMENT.md](https://github.com/Alyeldin22/eventseat-api/blob/main/docs/DEPLOYMENT.md).

| Script                               | What it does                                |
| ------------------------------------ | ------------------------------------------- |
| `npm start`                          | Dev server                                  |
| `npm run build`                      | Production build to `dist/eventseat-web`    |
| `npm test` / `npm run test:ci`       | Unit tests (watch / headless with coverage) |
| `npm run lint` / `npm run typecheck` | angular-eslint / `tsc` for app and specs    |

## Architecture

```mermaid
flowchart TB
  subgraph Pages["features/*/pages (routed, lazy)"]
    P[EventList · EventDetails · SeatSelection · Booking · Tickets · CheckIn · Organizer]
  end
  subgraph Stores["features/*/data-access (signal stores)"]
    S[EventListStore · SeatSelectionStore · BestSeatsStore · CheckInStore · NotificationsStore]
  end
  subgraph Core["core/"]
    AS[AuthStore<br/>access token in memory]
    API[ApiClient + typed feature APIs]
    INT[Interceptors<br/>auth + refresh · Accept-Language · errors]
    RT[RealtimeService<br/>one Socket.io connection]
    I18N[LanguageService<br/>lang + dir=rtl]
  end
  P -->|signals| S
  S --> API --> INT -->|"HTTP /api/v1"| BE[(EventSeat API)]
  S --> RT <-->|"seats:changed · notification:new"| BE
  INT --> AS
  P --> I18N
```

Components render signals and forward user intent; stores own state and side effects; pure functions next to the stores (`seat-selection.ts`, `price-breakdown.ts`, `event-query.ts`, ...) hold the logic and are unit-tested on their own.

## Project structure

```
src/app/
  core/                 app-wide singletons
    auth/               AuthStore (signals), AuthApi, auth interceptor, guards
    config/             API_BASE_URL token
    http/               ApiClient, ApiError, interceptors (Accept-Language, error normalization)
    i18n/               Transloco setup, LanguageService (lang + dir), loader
    layout/             header
    realtime/           RealtimeService: one Socket.io connection, ref-counted seat feeds, notifications
    time/               ServerClock (server time offset for countdowns)
    ui/                 CONFIRM token (native confirm dialog, stubbed in tests)
  shared/
    format/             money, percent and countdown formatting (minor units ↔ display, digits per language)
    forms/              validators shared by forms (password rules mirror the API)
    pipes/              money pipe
    ui/                 reusable presentational components (language switcher, field error, pagination)
  features/<feature>/
    pages/              routed, smart components
    components/         presentational components (signal inputs/outputs)
    data-access/        typed API clients + signal stores
public/i18n/            en.json, ar.json
```

Rules: lazy-loaded feature routes, `ChangeDetectionStrategy.OnPush` on every component (enforced by ESLint), typed HTTP clients, and no business logic in components - state lives in signal stores.

## Authentication

| Piece             | File                            | What it does                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthStore`       | `core/auth/auth.store.ts`       | Signal store for the session. The access token lives **in memory only**; a reload restores the session through the API's httpOnly refresh cookie (`provideAuth()` runs this at startup). `refresh()` is single-flight, so parallel 401s trigger one refresh. That matters because the API rotates refresh tokens and treats a second use as theft. |
| `authInterceptor` | `core/auth/auth.interceptor.ts` | Adds `Authorization: Bearer ...` to API calls only. On `TOKEN_EXPIRED` / `INVALID_TOKEN` it refreshes once and replays the request; if the refresh fails it sends the user to `/auth/login?returnUrl=...`.                                                                                                                                         |
| Guards            | `core/auth/auth.guards.ts`      | `authGuard`, `guestGuard`, `roleGuard('ORGANIZER', 'ADMIN')`. They wait for the startup session check, so a reload on a protected page doesn't bounce to login.                                                                                                                                                                                    |
| Pages             | `features/auth/pages/`          | Translated login and register forms (typed reactive forms, field errors with `aria-describedby`, password visibility toggle, role choice). Return URLs are restricted to in-app paths.                                                                                                                                                             |

Routes: `/auth/login`, `/auth/register` (guests), `/account`, `/events/:id/book`, `/bookings/**`, `/tickets/**` and `/notifications` (signed in), `/organizer/**` incl. `/organizer/events/:id/check-in` (organizers and admins), `/forbidden`.

## Events and organizer area

| Piece               | File                                                   | What it does                                                                                                                                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Event list          | `features/events/pages/event-list-page.ts`             | Public catalogue at `/events`. **The URL is the source of truth**: query params (`q`, `category`, `city`, `sort`, `page`) are bound as inputs, parsed safely (`data-access/event-query.ts`), and every filter change navigates, so searches are shareable and the back button works.                              |
| `EventListStore`    | `features/events/data-access/event-list.store.ts`      | Signal store; `switchMap` cancels an older search when a newer one starts, so results never arrive out of order. Keeps the current cards while loading.                                                                                                                                                           |
| Filters             | `features/events/components/event-filters.ts`          | Debounced search and city inputs, category toggle chips (`aria-pressed`), sort select.                                                                                                                                                                                                                            |
| Event details       | `features/events/pages/event-details-page.ts`          | `/events/:id`: date/time in the active locale, venue, price per seat type (falls back to the standard price like the API), and a read-only seat map. Owners see an edit link; drafts and cancelled events are flagged.                                                                                            |
| Seat map preview    | `features/venues/components/seat-map-preview.ts`       | SVG with one dot per seat coloured by type, stage/field drawn per layout, legend with counts. The plan itself stays left-to-right in Arabic (the stage does not move); the legend follows the page direction.                                                                                                     |
| Organizer dashboard | `features/organizer/pages/organizer-dashboard-page.ts` | `/organizer`: the organizer's events in every status with filter tabs, paging and status-aware actions (publish, cancel and delete with confirmation).                                                                                                                                                            |
| Event form          | `features/organizer/pages/event-form-page.ts`          | `/organizer/events/new` and `/:id/edit`: typed reactive form with venue picker, `datetime-local` start/end (cross-field rule), per-seat-type prices entered in major units and sent in minor units, tags, https image URL. Shows the clashing event on `EVENT_SCHEDULE_CONFLICT`; locks the venue once published. |
| Venue form          | `features/organizer/pages/venue-form-page.ts`          | `/organizer/venues/new`: pick theatre / stadium / flat and its numbers (same limits as the API); a debounced preview call shows the real capacity and seat map before saving.                                                                                                                                     |

Pure mapping logic (form ↔ API payload, URL ↔ query, seat-map bounds, money) lives in plain functions next to the stores and is unit-tested on its own.

## Seat selection and checkout

| Piece                | File                                                    | What it does                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seat picker          | `features/bookings/components/seat-picker.ts`           | Interactive SVG seat map. Every seat is a `role="checkbox"` with a translated label ("Stand 3, row B, seat 7, VIP: available") and `aria-checked` / `aria-disabled`. A **roving tabindex** makes the map a single Tab stop; Enter or Space toggles a seat.                                                                                                |
| Keyboard navigation  | `features/bookings/data-access/seat-selection.ts`       | `SeatGrid`: arrow keys follow the drawing (ArrowRight always goes to the seat drawn on the right, even in rows numbered right to left), Up/Down jump to the nearest seat in the neighbouring row (works for curved stadium rows), Home/End follow the **reading direction**, so in Arabic Home is the right-most seat. The plan itself is never mirrored. |
| `SeatSelectionStore` | `features/bookings/data-access/seat-selection.store.ts` | Live availability (Socket.io deltas, see below), selection with a seat limit, live prices per seat type and the hold request. On `SEATS_UNAVAILABLE` it drops the taken seats, tells the user which ones, and refreshes the map; on `HOLD_ALREADY_ACTIVE` it links to the running hold.                                                                   |
| Checkout             | `features/bookings/pages/booking-page.ts`               | `/bookings/:id`: hold countdown, seat list and total, confirm / release. Buttons come from the API's `actions` list, so lifecycle rules live only on the server. When the countdown ends or the server answers `409`, the booking is re-read and shown in its real state (e.g. expired, with a link to choose seats again).                               |
| Hold countdown       | `features/bookings/components/hold-timer.ts`            | `role="timer"` with one polite announcement when the last minute starts. Uses `ServerClock`, which applies the offset from each response's `meta.serverTime`, so a wrong device clock cannot show the wrong time left. Digits follow the language (`٠٩:٠٥`).                                                                                              |
| My bookings          | `features/bookings/pages/my-bookings-page.ts`           | `/bookings`: the user's bookings with status filter chips and paging.                                                                                                                                                                                                                                                                                     |

## Dynamic pricing, best seats and the waitlist

| Piece             | File                                                      | What it does                                                                                                                                                                                                                                                                    |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live prices       | `features/pricing/data-access/`                           | `PricingApi` reads `GET /events/:id/pricing`; `price-breakdown.ts` picks the current price per seat type (falling back to base prices if the quote fails) and turns the event's rule into one translated sentence.                                                              |
| Price badges      | `features/pricing/components/price-adjustments.ts`        | "Early bird -20%", "High demand +10%": each adjustment is translated by its code and the percentage is formatted per language (`formatBasisPoints`).                                                                                                                            |
| Event page prices | `features/events/pages/event-details-page.ts`             | The base price is struck through when a rule moves it (with a screen-reader label), plus a note explaining the event's rule.                                                                                                                                                    |
| Best seats finder | `features/bookings/components/best-seats-finder.ts`       | "Find the best seats for N people": quantity stepper and seat-type filter, then up to three scored options (one per row) with their place, total and strong points. One click puts an option on the map; the results region is `aria-live`.                                     |
| `BestSeatsStore`  | `features/bookings/data-access/best-seats.store.ts`       | `switchMap` cancels an older search; errors are caught per search so the stream survives them.                                                                                                                                                                                  |
| Seat selection    | `features/bookings/data-access/seat-selection.store.ts`   | Prices the selection with the live quote (refreshed with availability, since demand pricing moves as seats sell) and shows base total, savings or surcharge. `selectSeats()` applies a suggestion, skipping seats taken in the meantime.                                        |
| Checkout          | `features/bookings/pages/booking-page.ts`                 | Shows the base price beside seats whose price was set by a rule at hold time.                                                                                                                                                                                                   |
| Waitlist panel    | `features/waitlist/components/waitlist-panel.ts`          | On the event page: join with a group size and an accessible-seating need (served first), see your place in line, leave, or follow the offer link to choose seats before the offer expires. Guests get a sign-in link that returns to the event.                                 |
| Pricing rule form | `features/organizer/data-access/pricing-strategy-form.ts` | Organizers pick fixed, demand-based (editable steps, kept in ascending order by a validator), early-bird or last-minute pricing in percent; the mapping converts to basis points and shares for the API. Only the chosen rule's fields are enabled, so only they are validated. |

## Real time, tickets, check-in and notifications

| Piece             | File                                                    | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RealtimeService` | `core/realtime/realtime.service.ts`                     | One Socket.io connection for the app, opened lazily. Seat feeds are **reference-counted** per event (first subscriber joins the room, last one leaves it) and re-joined after a reconnect. The access token is read on every handshake; a `TOKEN_EXPIRED` rejection runs the single-flight refresh once and retries; a user change reconnects. `reconnected()` tells stores to reload what pushes may have missed. The socket sits behind a `SOCKET_FACTORY` token, so specs drive it with a fake (`src/testing/fake-socket.ts`). |
| Live seat map     | `features/bookings/data-access/seat-selection.store.ts` | Applies `seats:changed` deltas with the pure `applySeatChange` (`seat-selection.ts`). Messages older than the HTTP snapshot are ignored; a picked seat someone else takes is dropped and named; demand prices are re-read once after a burst of sales (debounced); polling only runs while the connection is down. A badge says whether the map is live.                                                                                                                                                                          |
| My tickets        | `features/tickets/pages/my-tickets-page.ts`             | `/tickets`: tickets grouped by event (`groupByEvent`), status chips, `?event=` filter used by the booking page's "View your tickets" link.                                                                                                                                                                                                                                                                                                                                                                                        |
| Ticket            | `features/tickets/pages/ticket-page.ts`                 | `/tickets/:id`: the QR code (a PNG data URL from the API), seat, seat type and the typable short code (`dir="ltr"` in Arabic). Used or cancelled tickets grey out their QR code.                                                                                                                                                                                                                                                                                                                                                  |
| Check-in screen   | `features/organizer/pages/check-in-page.ts`             | `/organizer/events/:id/check-in` (linked from published events): a code field that keeps focus, so USB/Bluetooth scanners that type and press Enter work; camera scanning through the browser's `BarcodeDetector` where available (`components/qr-scanner.ts`). Big admitted / not-admitted result with the translated reason and local times, recent scans and door totals.                                                                                                                                                      |
| `CheckInStore`    | `features/organizer/data-access/check-in.store.ts`      | Ignores empty input, scans while one is in flight, and the same code again within 3 s (a camera reads one QR code many times a second). `describeRejection` maps each API rejection code and its details to a translated message.                                                                                                                                                                                                                                                                                                 |
| Notifications     | `features/notifications/`                               | App-wide `NotificationsStore`: loads the feed on sign-in, prepends Socket.io pushes (deduplicated), marks read optimistically, reloads after a reconnect, clears on sign-out. `viewOf` turns a type plus parameters into a translation key and a link (booking, ticket or seat map). Header bell with unread badge and panel (Escape / outside click close it), and a `/notifications` page.                                                                                                                                      |

## Internationalization and RTL

- Every UI string is a Transloco key; `public/i18n/en.json` and `ar.json` are kept in key parity by a unit test.
- `LanguageService` (`core/i18n/language.service.ts`) is the single source of truth: it sets Transloco's active language, `<html lang>` and `<html dir="rtl">`, and remembers the choice.
- Layout uses logical Tailwind utilities (`ms-*`, `ps-*`, `text-start`, `start-*`) so it mirrors automatically in Arabic. Arabic uses the Cairo typeface.
- Dates use Angular's locale data (Arabic is registered in `provideI18n()`); prices use `Intl.NumberFormat` (`ar-EG` digits in Arabic) through the `money` pipe.
- API errors carry stable codes; `ApiError.translationKey` maps them to `errors.<CODE>` so every server error is shown in the user's language.

## Screenshots

To capture from a running stack (`docker compose up` in eventseat-api, then the demo seed), in English and in Arabic (RTL):

| Screen                                                                       | Route                                                          |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Event list with search, category chips and sort                              | `/events`                                                      |
| Event details with live prices and seat-map preview                          | `/events/:id`                                                  |
| Seat picker with the best-seats finder, live badge and price summary         | `/events/:id/book`                                             |
| Checkout with the hold countdown                                             | `/bookings/:id`                                                |
| My bookings                                                                  | `/bookings`                                                    |
| My tickets and a ticket with its QR code                                     | `/tickets`, `/tickets/:id`                                     |
| Notifications panel and page                                                 | header bell, `/notifications`                                  |
| Organizer dashboard, event form (pricing rules), venue form (layout preview) | `/organizer`, `/organizer/events/new`, `/organizer/venues/new` |
| Organizer check-in screen                                                    | `/organizer/events/:id/check-in`                               |
| Login and register                                                           | `/auth/login`, `/auth/register`                                |

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (enforced by commitlint); Husky runs lint-staged before each commit.

## License

MIT
