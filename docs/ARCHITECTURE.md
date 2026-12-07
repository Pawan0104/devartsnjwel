# Architecture

## Shape

```
aurelia/
├─ docker-compose.yml          # local MongoDB
├─ package.json                # workspace scripts
├─ docs/                       # contracts (this folder)
├─ server/
│  ├─ .env.example
│  └─ src/
│     ├─ server.js             # bootstrap + static SPA in production
│     ├─ app.js                # express app assembly
│     ├─ config/               # env, mongo, cloudinary, razorpay, mail
│     ├─ models/               # Mongoose schemas + indexes
│     ├─ middleware/           # auth, rbac, validate, errors, upload, audit, rate-limit
│     ├─ services/             # pricing, inventory, orders, payments, seo, mail
│     ├─ controllers/          # HTTP orchestration
│     ├─ routes/               # public, auth, shop, admin, uploads
│     ├─ utils/                # api response, async handler, slug, money, errors
│     ├─ seeds/                # idempotent demo data
│     └─ tests/                # node:test + supertest
└─ client/
   ├─ index.html
   ├─ vite.config.js
   ├─ tailwind.config.js
   └─ src/
      ├─ main.jsx, App.jsx, index.css
      ├─ api/                  # axios client + typed-ish endpoint helpers
      ├─ store/                # Redux Toolkit slices
      ├─ components/           # layout, ui primitives, product cards, forms
      ├─ pages/                # storefront routes
      ├─ admin/                # protected admin routes + generic CRUD screens
      └─ hooks/, utils/
```

## Request flow

1. Client calls `/api/...` through one Axios instance that attaches the JWT and guest cart token.
2. Express applies global middleware: Helmet, CORS (credentialed), compression, JSON limits, rate limits, request id.
3. Route-level middleware authenticates/authorises and validates body/query/params with Zod.
4. Controller calls a service. Services own business rules (price, stock, coupons, payments) and never trust client prices.
5. Mongoose models enforce schema, indexes and referential checks.
6. Errors go to one `errorHandler` producing `{ success:false, error:{ code, message, details } }`.

## Server-authoritative customisation

`POST /api/products/:id/quote` and `POST /api/cart/items` accept **option ids/values only**:

```json
{
  "metalId": "...", "purityId": "...", "gemstoneId": "...",
  "shape": "round", "size": "6.5", "carat": 1.2, "settingId": "...",
  "quantity": 1
}
```

The server loads the product's `customization` configuration, rejects options not enabled for that product, resolves each adjustment, computes the unit price in paise, and returns a signed quote token (HMAC of product id, configuration hash, unit price, expiry). Cart and order creation recompute from the product configuration — the client's displayed price is never accepted. Product options are stored as snapshots in order items.

## Money & tax

- All monetary DB fields are integers in minor units (paise for INR).
- `TaxRate` is admin-configurable per site settings (default 3% on jewellery, configurable in settings).
- Shipping: free above `freeShippingThreshold`, otherwise flat `shippingFee`, both admin-configurable.
- Coupons: percentage or fixed amount, min spend, max discount, usage cap, expiry, per-customer cap, stackable flag.

## Stock rule

`Inventory` documents are per `ProductVariant` (variant = product + normalised configuration key). Cart does not reserve stock. On order creation, stock is reserved atomically with `findOneAndUpdate` using `quantity >= needed`; on payment failure/expiry it is released. Overselling is rejected with `INSUFFICIENT_STOCK`.

## Roles & permissions

Roles: `customer`, `staff`, `admin`, `superadmin`.
Permissions are strings such as `product:write`, `order:refund`, `user:manage`, `settings:write`. `requirePermission('product:write')` checks the admin user's permission set; `superadmin` bypasses. Customer routes use `requireAuth` and ownership checks. Audit logs record actor, action, entity, before/after and IP for admin mutations.

## Integrations

- **Razorpay**: server creates order with `amount` in paise; webhook/checkout verification uses HMAC SHA256 over `order_id|payment_id` with `RAZORPAY_KEY_SECRET`. Missing key = online payment disabled in UI.
- **Cloudinary**: multer memory storage → `upload_stream` with folder `aurelia/<type>`, allowed MIME allowlist, 8 MB limit. Local disk fallback for development only.
- **Email**: Nodemailer SMTP with templates in `services/mail.service.js`; console transport when unconfigured.
- **WhatsApp**: configurable phone number rendered as `wa.me/<number>?text=...` deep links with order/product context. No third-party API required.

## Testing strategy

- Backend: `node --test` + Supertest for auth, quoting, cart totals, coupon math, order idempotency, RBAC, signature verification.
- Frontend: Vitest for money/format/config helpers; build must pass; Playwright smoke checks for critical flows when a MongoDB test instance is available.
