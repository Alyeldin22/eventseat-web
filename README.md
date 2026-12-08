# EventSeat Web

[![CI](https://github.com/Alyeldin22/eventseat-web/actions/workflows/ci.yml/badge.svg)](https://github.com/Alyeldin22/eventseat-web/actions/workflows/ci.yml)

Angular front end for **EventSeat**, an event-ticketing platform with interactive seat maps, fair seat holds and smart pricing. Fully bilingual: **English and Arabic with complete right-to-left (RTL) layout**. The API lives in [eventseat-api](https://github.com/Alyeldin22/eventseat-api).

> Work in progress - built in 7 daily steps. Roadmap and architecture: [eventseat-api/ROADMAP.md](https://github.com/Alyeldin22/eventseat-api/blob/main/ROADMAP.md) · [docs/ARCHITECTURE.md](https://github.com/Alyeldin22/eventseat-api/blob/main/docs/ARCHITECTURE.md)

## Tech stack

Angular 20 (standalone components, Signals, OnPush everywhere) · RxJS · Angular Router (lazy features) · Tailwind CSS v4 · Transloco · Karma + Jasmine · GitHub Actions

## Getting started

```bash
nvm use        # Node 22
npm install
npm start      # http://localhost:4200 - expects the API on http://localhost:4000
```

| Script | What it does |
| --- | --- |
| `npm start` | Dev server |
| `npm run build` | Production build to `dist/eventseat-web` |
| `npm test` / `npm run test:ci` | Unit tests (watch / headless with coverage) |
| `npm run lint` / `npm run typecheck` | angular-eslint / `tsc` for app and specs |

## Project structure

```
src/app/
  core/                 app-wide singletons
    auth/               AuthStore (signals), AuthApi, auth interceptor, guards, session restore
    config/             API_BASE_URL token
    http/               ApiClient, ApiError, interceptors (Accept-Language, error normalization)
    i18n/               Transloco setup, LanguageService (lang + dir), loader
    layout/             header
  shared/
    forms/              validators, translated field errors
    pipes/              localizedDate (Intl, follows the active language)
    ui/                 reusable presentational components (language switcher)
  features/<feature>/
    pages/              routed, smart components
    components/         presentational components (signal inputs/outputs)
    data-access/        typed API clients + signal stores
public/i18n/            en.json, ar.json
```

Rules: lazy-loaded feature routes, `ChangeDetectionStrategy.OnPush` on every component (enforced by ESLint), typed HTTP clients, and no business logic in components - state lives in signal stores.

## Authentication

| Piece | File | What it does |
| --- | --- | --- |
| `AuthStore` | `core/auth/auth.store.ts` | Signal store for the user, role and access token. Tokens live **in memory only**; a reload resumes the session through the API's httpOnly refresh cookie. `refreshSession()` is single-flight, so many simultaneous 401s cause one refresh. |
| `authInterceptor` | `core/auth/auth.interceptor.ts` | Adds `Authorization: Bearer` to API calls only. On `401 TOKEN_EXPIRED` it refreshes once and replays the request; if that fails the user goes to `/auth/login?returnUrl=…`. |
| Guards | `core/auth/auth.guards.ts` | `authGuard`, `guestGuard` and the `roleGuard(...roles)` factory. All wait for the startup session check so a reload never bounces a signed-in user. |
| Pages | `features/auth/pages/` | Login and register with typed reactive forms that mirror the API rules, accessible errors and a password toggle. |
| Safety | `core/auth/return-url.ts` | `returnUrl` only accepts in-app paths (no open redirects). |

Routes: `/auth/login`, `/auth/register` (guests only), `/account` (signed in), `/organizer` (`ORGANIZER` or `ADMIN`).

## Internationalization and RTL

- Every UI string is a Transloco key; `public/i18n/en.json` and `ar.json` are kept in key parity by a unit test.
- `LanguageService` (`core/i18n/language.service.ts`) is the single source of truth: it sets Transloco's active language, `<html lang>` and `<html dir="rtl">`, and remembers the choice.
- Layout uses logical Tailwind utilities (`ms-*`, `ps-*`, `text-start`, `start-*`) so it mirrors automatically in Arabic. Arabic uses the Cairo typeface.
- Emails are entered in `dir="ltr"` inputs even in Arabic, and dates use `localizedDate` (Intl, `ar-EG` digits).
- API errors carry stable codes; `ApiError.translationKey` maps them to `errors.<CODE>` so every server error is shown in the user's language.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (enforced by commitlint); Husky runs lint-staged before each commit.

## License

MIT
