# Furtu admin

Staff dashboard for the **Furtu** website. Staff use it to answer enquiries, manage the product catalogue, edit every section of the website, manage photos, subscribers, settings, email, users and two-step login.

It is a static single-page app. All data and sign-in live in the [Furtu API](https://github.com/furtucompany/backend) (`/v1/admin/*` and `/v1/auth/*`, staff session cookie). It replaces the `/admin` part of the old single Next.js app and keeps its look (the same `admin.css` and markup), so staff see the same admin.

| Repo                                                   | Role                                                |
| ------------------------------------------------------ | --------------------------------------------------- |
| [backend](https://github.com/furtucompany/backend)     | API, PostgreSQL, photo bucket, sign-in, email       |
| [furtuweb](https://github.com/furtucompany/furtuweb)   | Public website                                      |
| **admin** (this repo)                                  | Staff dashboard                                     |

## Features

- **Dashboard**: new enquiries, enquiries in the last 30 days, live products, subscribers, latest enquiries and "what buyers ask for".
- **Enquiries**: status tabs with counts, search, type filter, pages of 25, tick rows to change status or delete in one go, CSV export. The enquiry page has reply by email (with the sent thread), call, WhatsApp, follow-up status and internal notes.
- **Website content**: the home page top to bottom. Move sections, show or hide them, add new sections (with a "place it after" choice), duplicate or delete added ones, restore the original order. Each section's form is built from the API's field definitions (`GET /v1/admin/content/definitions` / the section's `fields`): text, long text, choices, links, photos, switches, groups, lists of lines and lists of items. "Restore original" puts a built-in section back. Leaving with unsaved changes asks first (closing the tab or moving to another admin page).
- **Products**: list (All / Export / Import), Live/Hidden switch, create and edit (specifications rows, photo from the media library, page address, sort order), delete.
- **Origins, tea & FAQ**: the three short lists, edited and saved in one go.
- **Media library**: upload several photos at once, see where each is used, copy its path, delete unused uploads.
- **Subscribers** (+ CSV), **Settings** (contact details and links), **Email** (SMTP with presets, test email, automatic reply), **Users** (roles, reset password, reset two-step, remove), **Account** (password, two-step login with QR code and recovery codes, sign out everywhere), **Activity** and **System** (health checks, error list, backup download).
- **Roles**: editors see enquiries, products, content, media and subscribers. Settings, Email, Users, Activity and System are for administrators; the API enforces it, and the admin hides those pages for editors.
- Phones as well as computers: a sidebar on computers, a tab bar with "More" on phones. "Add to Home Screen" opens it like an app.

## Tech stack

|            |                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| Build      | Vite 8, TypeScript (strict)                                                                           |
| UI         | React 19, wako's `admin.css` (unchanged), Inter (self-hosted, `@fontsource-variable/inter`)           |
| Routing    | React Router 8 (data router, lazy route modules)                                                      |
| Data       | TanStack Query 5                                                                                      |
| API client | `openapi-fetch` with types generated from the API's `openapi.json` by `openapi-typescript`            |
| Tooling    | ESLint 10 (typescript-eslint, react-hooks), `node --test` for helpers                                 |
| Production | `npm start` (zero-dependency `server.mjs`) on AletCloud; Docker → `caddy:2-alpine` for a VPS          |

## Getting started

Requirements: Node.js 24 (see `.nvmrc`; at least 22.12) and the [Furtu API](https://github.com/furtucompany/backend) running on `http://localhost:4100`.

```bash
npm ci
cp .env.example .env   # points at the local API (4100) and website (3100)
npm run dev            # http://localhost:5175
```

Sign in with a staff account. Locally that is the seed administrator from the backend's `.env` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`). More users are added under **Users**.

> The dev server is pinned to **port 5175** (`strictPort`). The API accepts browser requests only from `ADMIN_URL` (`http://localhost:5175` in development), for CORS and for its CSRF check on every change.

## Scripts

| Script              | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `npm run dev`       | Vite dev server on http://localhost:5175                             |
| `npm run build`     | Type-check (`tsc -b`) and build to `dist/`                           |
| `npm start`         | Serve `dist/` with `server.mjs` on `$PORT` (8080 by default)         |
| `npm run preview`   | Vite's preview server on port 5175                                   |
| `npm run typecheck` | TypeScript project build, no emit                                    |
| `npm run lint`      | ESLint                                                               |
| `npm test`          | Unit tests for the helpers (`node --test`)                           |
| `npm run check`     | `typecheck` + `lint` + `test` (what CI runs)                         |
| `npm run api:types` | Regenerate `src/api/schema.d.ts` from the API contract               |

## Environment

Vite compiles these into the bundle at **build time** (`src/env.ts` checks them when the app loads).

| Variable       | Local (`.env`)          | Production default (no value set)      | Purpose                                      |
| -------------- | ----------------------- | -------------------------------------- | -------------------------------------------- |
| `VITE_API_URL` | `http://localhost:4100` | `https://furtu-api.app.aletcloud.com`  | Furtu API base URL                           |
| `VITE_WEB_URL` | `http://localhost:3100` | `https://furtuweb.app.aletcloud.com`   | Public website: "View" links and its photos  |

A production build (`npm run build`) with neither `.env` nor the variables set falls back to the AletCloud app addresses (`vite.config.ts`). Production on furtu.org sets the variables instead (see Deployment). `.env` is git-ignored; only `.env.example` is committed.

## Project structure

```
src/
  main.tsx              entry: QueryClient (any 401 → /login?next=…), router
  router.tsx            routes (lazy-loaded pages); admin-only pages sit under <AdminOnly>
  env.ts                validated build-time env
  admin.css             wako's admin styles, unchanged
  api/
    schema.d.ts         GENERATED from the backend's openapi.json (do not edit)
    client.ts           openapi-fetch client (credentials: "include") + unwrap()
    errors.ts           ApiError, friendly messages, field errors
    query-client.ts     TanStack Query defaults and the global 401 handler
    media.ts, products.ts   queries and the multipart photo upload
  pages/                one file per screen, plus the signed-in layout (PanelLayout)
  components/           nav, logo, content editor, page layout, list editor, product form,
                        image picker, mail forms, shared bits (ui.tsx)
  lib/                  hooks (useAction, useTitle), dates and status labels (Addis Ababa time),
                        field types + blank(), photo addresses, session, utils (+ tests)
```

## How it talks to the API

- **Types from the contract.** `src/api/schema.d.ts` is generated from the backend's `openapi.json` and committed. After the API changes: `npm run api:types` (reads `../backend/openapi.json`; or `OPENAPI_URL=http://localhost:4100/openapi.json npm run api:types`).
- **Session.** `POST /v1/auth/login` sets the HttpOnly `furtu_session` cookie on the API host; if the account uses two-step login, the answer is `{step:"code"}` and `POST /v1/auth/login/code` finishes. Every request is sent with `credentials: "include"`. **Any 401** sends staff to `/login?next=…`, and they come back to the same page after signing in.
- **Errors.** The API answers `{ error: { code, message, fields? } }`. Forms show `fields` next to the inputs; other failures show the API's message (or a friendly fallback for network and server errors). Success messages ("Saved. The website is updated.") come from the API too.
- **Photos.** Stored values are either `/images/...` (photos shipped with the website, shown from `VITE_WEB_URL`) or absolute bucket URLs. Uploads go to `POST /v1/admin/media` as multipart (`files`, up to 12 at a time, 8 MB each).
- **Downloads** (enquiries CSV, subscribers CSV, full backup) are plain links to `/v1/admin/export/*` on the API; the browser sends the session cookie.
- **Times** are shown in Africa/Addis_Ababa.

## Deployment

### AletCloud app hosting (production)

Production runs on the furtu.org domain:

| App      | Address                   |
| -------- | ------------------------- |
| Website  | https://furtu.org         |
| API      | https://api.furtu.org     |
| Admin    | https://admin.furtu.org   |

Variables for the admin app in the AletCloud console:

| Variable         | Value                       |
| ---------------- | --------------------------- |
| `VITE_API_URL`   | `https://api.furtu.org`     |
| `VITE_WEB_URL`   | `https://furtu.org`         |
| `STORAGE_ORIGIN` | `https://s3.aletcloud.com`  |

The domain is not written in the code: without these variables the build falls back to the AletCloud app addresses (`https://furtu-api.app.aletcloud.com`, `https://furtuweb.app.aletcloud.com`).

AletCloud app hosting builds with **Cloud Native Buildpacks**, not the Dockerfile:

1. `npm ci`, then `npm run build` (buildpack setting `BP_NODE_RUN_SCRIPTS=build`). The build needs no API. The `VITE_*` values are compiled into the bundle **at build time**, so the build must see them. The build log prints the addresses it used (`[furtu-admin] API … · website …`); after the first deploy, check it says `https://api.furtu.org`. If it shows the app.aletcloud.com fallbacks, the variables did not reach the build, and `npm start` also warns about the mismatch when it starts.
2. `npm start` runs `server.mjs`: a dependency-free Node server for `dist/`. It listens on `$PORT` (8080 by default) on `0.0.0.0`, falls back to `index.html` for client routes, caches `/assets/*` for a year (a missing asset is a real 404), answers `GET /healthz` with `ok`, and sends the security headers below.

`server.mjs` reads the API and website addresses the bundle was built with from `dist/build-env.json` (written by the build) for its Content-Security-Policy. Runtime overrides:

| Variable         | Default                         | Used for                                                       |
| ---------------- | ------------------------------- | -------------------------------------------------------------- |
| `API_ORIGIN`     | the build's `VITE_API_URL`      | `connect-src` (API calls)                                      |
| `WEB_ORIGIN`     | the build's `VITE_WEB_URL`      | `img-src` (photos shipped with the website, `/images/...`)     |
| `STORAGE_ORIGIN` | `https://s3.aletcloud.com`      | `img-src` (uploaded photos in the bucket); space-separated     |

### Docker (a VPS)

```bash
docker build -t furtu-admin \
  --build-arg VITE_API_URL=https://api.furtu.org \
  --build-arg VITE_WEB_URL=https://furtu.org .
docker run -p 8080:80 furtu-admin
```

The image builds the app with Node and serves `dist/` with Caddy on `$PORT` (80 by default, plain HTTP; put it behind a TLS proxy). Build args `VITE_API_URL` / `VITE_WEB_URL` fall back to the AletCloud app addresses when not given; `STORAGE_ORIGIN` can be passed at build or run time. The `Caddyfile` has the same behaviour and headers as `server.mjs`.

### Security headers (both servers)

A strict `Content-Security-Policy` (scripts only from this app; API calls only to the API; photos from this app, the website and the bucket), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, HSTS and `X-Robots-Tag: noindex, nofollow` (`robots.txt` disallows everything too).

### Checklist for a new environment

1. **API**: `ADMIN_URL` must be exactly this app's origin (`https://admin.furtu.org` in production). It controls CORS and the CSRF origin check. The admin and the API must be same-site (`admin.furtu.org` and `api.furtu.org` are) so the `SameSite=Lax` session cookie is sent.
2. **Addresses**: set `VITE_API_URL` and `VITE_WEB_URL` for the build (console variables on AletCloud, `--build-arg` for Docker), then redeploy. `PRODUCTION_DEFAULTS` in `vite.config.ts` is only the fallback.
3. **CSP**: if uploaded photos are not on `s3.aletcloud.com`, set `STORAGE_ORIGIN`.
