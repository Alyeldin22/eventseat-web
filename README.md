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

| Script                               | What it does                                |
| ------------------------------------ | ------------------------------------------- |
| `npm start`                          | Dev server                                  |
| `npm run build`                      | Production build to `dist/eventseat-web`    |
| `npm test` / `npm run test:ci`       | Unit tests (watch / headless with coverage) |
| `npm run lint` / `npm run typecheck` | angular-eslint / `tsc` for app and specs    |

## Project structure

```
src/app/
  core/                 app-wide singletons
    auth/               AuthStore (signals), AuthApi, auth interceptor, guards
    config/             API_BASE_URL token
    http/               ApiClient, ApiError, interceptors (Accept-Language, error normalization)
    i18n/               Transloco setup, LanguageService (lang + dir), loader
    layout/             header
  shared/
    forms/              validators shared by forms (password rules mirror the API)
    ui/                 reusable presentational components (language switcher, field error)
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

Routes: `/auth/login`, `/auth/register` (guests), `/account` (signed in), `/organizer` (organizers and admins), `/forbidden`.

## Internationalization and RTL

- Every UI string is a Transloco key; `public/i18n/en.json` and `ar.json` are kept in key parity by a unit test.
- `LanguageService` (`core/i18n/language.service.ts`) is the single source of truth: it sets Transloco's active language, `<html lang>` and `<html dir="rtl">`, and remembers the choice.
- Layout uses logical Tailwind utilities (`ms-*`, `ps-*`, `text-start`, `start-*`) so it mirrors automatically in Arabic. Arabic uses the Cairo typeface.
- Dates use Angular's locale data (Arabic is registered in `provideI18n()`).
- API errors carry stable codes; `ApiError.translationKey` maps them to `errors.<CODE>` so every server error is shown in the user's language.

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (enforced by commitlint); Husky runs lint-staged before each commit.

## License

MIT
