# Glow API

Express + MongoDB, TypeScript throughout, layered per module. This is the
service the Glow storefront talks to; the catalogue it serves is written by
`../glow-storefront/scripts/seed-glow.mjs`, not by this folder's own seed.

## Run it

```bash
npm install
cp .env.example .env          # every variable is listed there, with notes
npm run dev                   # http://localhost:3000
```

`npm run build` compiles with `tsc` into `dist/`, and `npm start` runs the
compiled build. On a host that sets `NODE_ENV=production` during the build,
install dev dependencies too (`npm ci --include=dev`) or `tsc` is not there to
run.

Swagger is at `/swagger-docs`, generated from the annotations in `docs/`.

### MongoDB

Transactions need a replica set. The API says so at boot and falls back to
compensating actions; stock and coupon caps are enforced by conditional atomic
updates, so the critical paths hold either way. A single-node replica set
(`mongod --replSet rs0` plus `rs.initiate()`) is enough locally.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | tsx watch, no build step |
| `npm run build` | `tsc` → `dist/` |
| `npm start` | run the compiled build |
| `npm run typecheck` | types only |
| `npm test` | vitest, unit + e2e |
| `npm run create-admin <email> [password]` | create or promote an admin (confirmed) |

## Layout

```
src/
├── config/       env validation, database, cloudinary, passport
├── modules/      one folder per domain (product, order, user, …)
├── shared/       services, middleware, templates, constants
├── docs/         swagger annotations
└── main.ts
```

## Environment

`src/config/env.ts` reads everything once at boot and refuses to start in
production when a required value is missing or a placeholder. The four it names
in the log are `MONGODB_URI`, `SECRET_KEY` (32 characters or more),
`FRONTEND_URL` and `ALLOWED_ORIGINS` (no `*`). Mail is optional: without it each
order records `mailStatus: "skipped"` instead of pretending it was sent, and
`MAIL_API_KEY` sends over HTTPS for hosts that block SMTP.
