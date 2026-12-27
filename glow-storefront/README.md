# Glow storefront

The Glow shop front, talking to the API in `../ecommerce-glow/backend/` over
HTTP only. Nothing in this directory imports from the API's source or shares
code with it.

Vite + React + TypeScript + Tailwind, with a real build step (`tsc --noEmit &&
vite build`). No CDN compiler, no design-tool runtime, no external asset host.

## What is here

| Path | What it is |
| --- | --- |
| `src/design/tokens.ts` | The single source of every colour, radius, shadow, type step and layout constant. |
| `tailwind.config.ts` | Reads every value from `tokens.ts`. No CSS-variable indirection, no duplicated hex. |
| `src/styles/index.css` | Base layer, component layer (`card-soft`, `btn-primary`, `media-4-5`, `chip`…), and the one direction-dependent rule. |
| `src/i18n/` | Arabic is the source of truth; `en` is typed against it. The provider sets `lang`/`dir` on `<html>`. |
| `src/lib/api.ts` | Typed client for the existing Express backend. |
| `src/lib/catalogue.ts` | English copy for the seeded catalogue, keyed by fixed product id. |
| `src/pages/` | Home, Products (listing + filters), ProductDetail, Cart, Checkout, Contact, the account screens, and the admin console at `/admin`. |
| `scripts/seed-glow.mjs` | Writes the Glow catalogue into the existing Mongo database. |
| `scripts/token-sheet.mjs` | Renders the token sheet from `tokens.ts`. |
| `CREDITS.md` | Every stock photograph, its photographer and its licence. |

## Running it

The backend is the existing one in `../ecommerce-glow/backend`. This frontend
needs two things from it: a database with the Glow catalogue, and a CORS origin
for this dev server.

```bash
npm install

# point at your Mongo, then write the Glow catalogue
MONGODB_URI="mongodb://127.0.0.1:27017/glow" npm run seed

# start the backend (from ../ecommerce-glow/backend)
MONGODB_URI="mongodb://127.0.0.1:27017/glow" \
SECRET_KEY="<any long random string>" \
PORT=3099 \
ALLOWED_ORIGINS="http://127.0.0.1:5200" \
npx tsx src/main.ts

# start this frontend
VITE_API_URL=http://127.0.0.1:3099 npx vite --port 5200
```

`VITE_API_URL` is the only build-time setting. It defaults to
`http://localhost:3000` to match the backend's default port.

```bash
npm run build      # typecheck + production build into dist/
npm run token-sheet  # writes token-sheet.html, printable at 1440px wide
```

## The seed

`scripts/seed-glow.mjs` writes 11 categories, 3 brands and 67 products into
the same collections the backend already uses, with fixed ids
(`glow/seed/...`) so re-running it is idempotent. It talks to Mongo through the
raw driver rather than the backend's models, because the backend's own
`npm run seed` inserts a furniture catalogue and the backend was out of scope
for this phase. No backend source was modified.

It writes no reviews and no invented sales. It refuses to run without
`MONGODB_URI` (the older name `CONNECTED_WITH_DB` is still read), so it cannot
quietly write to a default local database.

## Known gaps

- Product variants (size, colour) are presentational. The backend's `Product`
  model has no variant subdocument, so the pills render and select but nothing
  downstream reads them. Adding them is a backend change.
- English catalogue copy lives in `src/lib/catalogue.ts`, because the `Product`
  model has a single `name` and `description`. Proper bilingual content is a
  schema change.
- Cart, checkout, accounts, the admin screens at `/admin` and the contact form
  are wired to the API. Deploying it is `../DEPLOY.md`.
- **A gift set is a product, not a bundle.** The backend's `Product` model has
  no composition, component-list or bundle field, and there is no separate
  bundle collection. So a set ships as an ordinary SKU with its own price and
  its own stock, and the contents are stated in the description ("شمعة ٢٠٠ جم
  وصابونة ١٠٠ جم"), not linked to the rows they are made of. The consequence,
  stated plainly: buying a set does not decrement the stock of the candle or
  the soap inside it, and the set's price is not derived from its parts. It is a
  price the seller set. If the catalogue grows past a handful of sets, or if
  stock has to stay true across a set and its components, that needs a
  composition field on the product (an array of `{ product, quantity }`) plus
  stock logic in the order service. Until then, a set is a product whose
  description happens to name other products, and it should be priced and
  stocked by hand.
