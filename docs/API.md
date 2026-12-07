# API reference

Base URL `/api`. All responses: `{ success: true, data, meta? }` or `{ success:false, error:{ code, message, details? } }`.
List responses include `meta: { page, limit, total, totalPages }`.
Auth: send `Authorization: Bearer <token>`; guests send the `cartToken` cookie automatically.

## Public

| Method | Route | Notes |
| --- | --- | --- |
| GET | `/health` | liveness |
| GET | `/nav` | configurable mega-menu tree (categories + collections + gemstones) |
| GET | `/banners?placement=hero` | active banners |
| GET | `/categories?tree=true` | category tree or flat list |
| GET | `/categories/:slug` | category + descendants |
| GET | `/collections`, `/collections/:slug` | collections |
| GET | `/gemstones`, `/metals`, `/purities`, `/option-sets` | configurator source data |
| GET | `/products` | `q,category,subcategory,collection,gemstone,metal,purity,diamondType,shape,occasion,availability,minPrice,maxPrice,sort,page,limit` |
| GET | `/products/:slug` | full detail + option sets + related products |
| GET | `/products/:slug/reviews` | approved reviews |
| POST | `/products/:id/quote` | server price quote for a configuration |
| GET | `/search/suggest?q=` | typeahead |
| GET | `/content/:key` | homepage/about/FAQ content blocks |
| GET | `/settings/public` | currency, COD/online payment flags, announcement, tax/shipping display |
| GET | `/seo/sitemap.xml`, `/seo/robots.txt` | generated SEO files |

## Auth & account

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/auth/register` | creates customer, returns token + user |
| POST | `/auth/login` | email/ password |
| POST | `/auth/refresh` | refresh token rotation |
| POST | `/auth/logout` | revoke refresh token |
| POST | `/auth/forgot-password` | emailed reset link (console in dev) |
| POST | `/auth/reset-password/:token` | set new password |
| GET | `/auth/me` | current user |
| PATCH | `/auth/me` | profile |
| GET/POST | `/addresses` | address book |
| PATCH/DELETE | `/addresses/:id` | address book |
| GET | `/users/me/orders` | order history |
| GET | `/users/me/orders/:id` | order tracking |
| GET | `/users/me/wishlist`, POST, DELETE `/:productId` | wishlist |
| GET | `/users/me/reviews`, POST `/reviews` | review management |
| GET | `/notifications` | in-app notifications |

## Cart & checkout

| Method | Route | Notes |
| --- | --- | --- |
| GET | `/cart` | hydrated cart with current server prices |
| POST | `/cart/items` | `{ productId, configuration, quantity }`; price recomputed server-side |
| PATCH | `/cart/items/:itemId` | quantity |
| DELETE | `/cart/items/:itemId` | remove |
| POST | `/cart/coupon` | `{ code }` validates against live cart |
| DELETE | `/cart/coupon` | remove |
| POST | `/checkout/quote` | address + shipping/coupon → totals (no mutation) |
| POST | `/orders` | create order; headers `Idempotency-Key`; reserves stock |
| GET | `/orders/:id` | order detail (owner or admin) |
| POST | `/orders/:id/cancel` | before processing |
| POST | `/orders/:id/return` | return request |

## Payments

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/payments/razorpay/create` | `{ orderId }` → `{ keyId, orderId, amount, currency }` |
| POST | `/payments/razorpay/verify` | `{ orderId, paymentId, signature }` HMAC verified server-side |
| POST | `/payments/webhook/razorpay` | raw body + `X-Razorpay-Signature` |
| POST | `/payments/cod/:orderId` | COD confirmation (admin or checkout flow) |

## Reviews, uploads, WhatsApp

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/reviews` | `{ productId, rating, title, body, orderId? }` |
| POST | `/uploads/image`, `/uploads/video` | multipart `file`, admin only, Cloudinary/local fallback |
| GET | `/whatsapp/config` | public number + prefilled message helper |

## Admin (`/api/admin/...`, permission-gated)

| Method | Route | Permission |
| --- | --- | --- |
| GET | `/dashboard` | `analytics:read` |
| GET | `/reports/sales?from&to&group=day` | `analytics:read` |
| GET/POST | `/products`, `/products/:id` | `product:read` / `product:write` |
| DELETE | `/products/:id` | `product:delete` |
| GET/POST/PATCH/DELETE | `/categories`, `/collections`, `/gemstones`, `/metals`, `/purities`, `/option-sets`, `/banners`, `/coupons`, `/content`, `/reviews`, `/returns`, `/refunds`, `/inventories`, `/notifications` | `<resource>:read|write|delete` |
| GET/PATCH | `/orders`, `/orders/:id` | `order:read` / `order:write` |
| POST | `/orders/:id/ship` | `order:write` (AWB/tracking) |
| GET/PATCH | `/users`, `/users/:id` | `user:manage` |
| GET/PATCH | `/admins`, `/admins/:id` | `admin:manage` |
| PATCH | `/settings` | `settings:write` |
| GET | `/payments`, `/audit-logs` | `payment:read`, `audit:read` |

Generic pagination/filter/sort applies to all admin list endpoints via `page`, `limit`, `sort`, `q`, `isActive`.

## Error codes

`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INSUFFICIENT_STOCK`, `INVALID_CONFIGURATION`, `PRICE_MISMATCH`, `COUPON_INVALID`, `PAYMENT_FAILED`, `SIGNATURE_INVALID`, `RATE_LIMITED`, `INTERNAL`.
