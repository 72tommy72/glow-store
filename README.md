# Glow

Source for the Glow store: one repository, two applications, each with its own
`package.json` and its own host.

```
glow-storefront/            React + Vite + Tailwind. The shop and its admin at /admin.
ecommerce-glow/backend/     Express + MongoDB API. Catalogue, orders, accounts, invoices.
DEPLOY.md                   How to put both online, step by step.
```

The storefront is Arabic-first and right-to-left, with the fonts bundled in
`glow-storefront/public/fonts`. Prices are in Egyptian pounds and live in the
database. Product photographs are local files under
`glow-storefront/public/images`; nothing is loaded from an external image host.

## Local

```bash
# 1. catalogue (also creates the owner account)
cd glow-storefront && npm install
MONGODB_URI="mongodb://127.0.0.1:27017/glow" \
  npm run seed -- --reset --owner=you@example.com --owner-password="a long password"

# 2. API
cd ../ecommerce-glow/backend && npm install
cp .env.example .env        # MONGODB_URI, SECRET_KEY, FRONTEND_URL, ALLOWED_ORIGINS
npm run dev                 # http://localhost:3000

# 3. storefront
cd ../../glow-storefront
VITE_API_URL=http://localhost:3000 npx vite --port 5200
```

## Deploy

`DEPLOY.md` at the root of this repository. Both applications run as two
services on one host, each pointing at its own folder, plus a free MongoDB Atlas
database. No card is needed for any of it.

The same document is also provided as a printed runbook (Arabic, PDF).
