# Devartsnjewels — Premium Jewellery E-commerce (MERN)

An original, independently branded premium jewellery storefront with a configurable product customisation engine, server-authoritative pricing, Razorpay checkout and a permission-based admin dashboard.

> Brand, copy, visual identity and code are original. No assets or source from the reference site are used.

## Stack

| Layer | Technology |
| --- | --- |
| Client | React 18 + Vite, Tailwind CSS 3, Redux Toolkit, React Router 7, Axios, react-hook-form + zod, `react-helmet-async` |
| Server | Node.js, Express 4, Mongoose 8, Zod validation, JWT + bcrypt, express-rate-limit, Helmet |
| Data | MongoDB (Atlas or local Docker) |
| Integrations | Razorpay, Cloudinary, Nodemailer (SMTP), WhatsApp click-to-chat |

## Quick start

```bash
# 1. install
npm install
npm run install:all

# 2. environment
cp .env.example server/.env
cp .env.example client/.env
# edit both files (MONGO_URI, JWT_SECRET, and integration keys)

# 3. start MongoDB (optional: use Atlas instead)
docker compose up -d mongo

# 4. seed demo catalogue (optional)
npm run seed

# 5. develop
npm run dev          # server :5000, client :5173
# or, without a local MongoDB:
npm run dev:memory
```

Open <http://localhost:5173>. Admin panel: <http://localhost:5173/admin>.
Demo admin (after seeding): `admin@aurelia.test` / `Admin@12345`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run API and Vite dev server together |
| `npm run build` | Production client build into `client/dist` |
| `npm start` | Serve built client and API from one Express process |
| `npm run seed` | Seed categories, gemstones, metals, option sets, products, admin, banners |
| `npm test` | Backend API/integration tests and client unit tests |
| `npm run dev:memory` | Zero-config dev mode using in-memory MongoDB (no Docker needed) |
| `npm run lint` | ESLint for client and server |

## Documentation

- [Architecture & folder structure](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [API reference](docs/API.md)
- [Frontend pages & navigation](docs/FRONTEND.md)
- [SEO & performance](docs/SEO.md)

## Implementation phases

- [x] Phase 0 — inspection, architecture, schemas, API and page contracts
- [x] Phase 1 — UI foundation, navigation, homepage
- [x] Phase 2 — categories, filters and catalogue
- [x] Phase 3 — product detail and customisation/pricing engine
- [x] Phase 4 — cart, wishlist, auth and checkout screens
- [x] Phase 5 — Razorpay, orders, inventory reservation, confirmations
- [x] Phase 6 — admin dashboard and resource management
- [x] Phase 7 — SEO, performance, tests, deployment configuration

See `docs/STATUS.md` for what is verified in this checkout and what still needs credentials.

## Configuration assumptions

- Prices are stored as **integer paise/minor units** everywhere on the server to avoid floating-point drift.
- Default currency is INR (`CURRENCY=INR`), display locale `en-IN`.
- External services are optional at boot. Missing Razorpay keys disable online payment but COD still works; missing Cloudinary keys fall back to local disk storage in development; missing SMTP logs mail to console. Integrations never fail the whole app at startup.
- Guest carts use an httpOnly `cartToken` cookie and merge into the user cart on login.
