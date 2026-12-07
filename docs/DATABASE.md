# MongoDB schema design

All `*_minor` fields are integers. All primary keys are ObjectIds. Every collection with list views has indexes matching its common filters; `createdAt`/`updatedAt` come from Mongoose timestamps.

## Collections

### User
`name, email(unique,lowercase), passwordHash, phone, role[customer|staff|admin|superadmin], permissions[], isActive, emailVerifiedAt, avatar, addresses[] (embedded Address subdocs with isDefault), wishlist Refs, resetTokenHash, resetTokenExpiresAt, lastLoginAt`.
Indexes: `email` unique, `role+isActive`, `createdAt`.

### Address
Embedded in `User.addresses` for transactional simplicity; also mirrored as a standalone collection with `userId`, `label`, `line1, line2, city, state, postalCode, country, phone, isDefault` for admin/customer management APIs.

### Category
`name, slug(unique), description, image, parentId (self-ref, null for root), order, isActive, seo{title,description}, attributes[]`.
Nested subcategories via `parentId`; `getCategoryTree` builds the tree in memory from one indexed query.
Indexes: `slug` unique, `parentId+order`, `isActive+order`.

### Collection
`name, slug(unique), description, image, banner, startDate, endDate, isActive, productIds[]`, `seo`.

### Gemstone
`name, slug(unique), type[natural|lab|synthetic], color, birthMonth, image, pricePerCaratMinor, isActive`.

### Metal
`name, slug(unique), colorHex, density, isActive`.
### Purity
`name (9K|14K|18K|...), metalId, priceMultiplierBps (basis points), isActive`.

### CustomisationOptionSet
`key (unique: metal|purity|gemstone|shape|carat|setting|ringSize), label, description, isRequired, values[] { value, label, priceAdjustmentMinor, multiplierBps, meta{}, isActive, order }`.
`Product.customization` picks which sets and which values are enabled per product.

### Product
`title, slug(unique), sku(unique), description, story, categoryIds[], collectionIds[], occasion[], gemstoneIds[], metalIds[], tags[], images[{url,publicId,alt,isPrimary}], video{url,publicId}, basePriceMinor, compareAtPriceMinor, costMinor, currency, ratingAvg, ratingCount, isActive, isFeatured, isNewArrival, isPersonalizable, customization{ metalIds[], purityIds[], gemstoneIds[], shapes[], caratRange{min,max,step}, settingIds[], ringSizes[], optionSetKeys[] }, variantDefaults, seo, dimensions, weightGrams, madeToOrder, leadTimeDays`.
Indexes: `slug` unique, `sku` unique, `isActive+isFeatured`, `categoryIds`, `gemstoneIds`, `collectionIds`, `basePriceMinor`, `title` text, `createdAt`.

### ProductVariant
`productId, configurationKey (sha256 of sorted config), attributes{} (resolved labels + ids), sku(unique), priceMinor, imageUrl, isActive`.
Index: `productId+configurationKey` unique, `sku` unique.

### Inventory
`variantId(unique), productId, quantity, reserved, lowStockThreshold, warehouse, trackInventory, isActive`.
Index: `variantId` unique, `productId`, `quantity`.

### Cart
`userId (nullable), guestToken (unique, sparse), items[{variantId, productId, snapshot{title,slug,image,configuration,attributes}, unitPriceMinor, quantity}], couponCode, updatedAt`.
Indexes: `userId` unique sparse, `guestToken` unique sparse.

### Wishlist
`userId(unique), items[{productId, addedAt}]`.

### Coupon
`code(unique uppercase), type[percent|fixed], value, minSpendMinor, maxDiscountMinor, usageLimit, usedCount, perCustomerLimit, startsAt, expiresAt, appliesTo{categoryIds,productIds}, isActive`.
Index: `code` unique.

### Order
`orderNumber(unique), userId (nullable), guestEmail, status[pending|paid|processing|shipped|delivered|cancelled|returned], fulfilmentStatus, items[{productId, variantId, title, slug, image, sku, configuration, attributes, unitPriceMinor, quantity, taxMinor, discountMinor, lineTotalMinor}], address snapshot, billing snapshot, pricing{ subtotalMinor, discountMinor, shippingMinor, taxMinor, totalMinor }, currency, couponCode, paymentMethod[razorpay|cod], paymentStatus[pending|paid|failed|refunded], idempotencyKey(unique sparse), notes, timeline[], tracking{provider,awb,url}, returnRequestId`.
Indexes: `orderNumber` unique, `userId+createdAt`, `status+createdAt`, `guestEmail`, `idempotencyKey` unique sparse.
**Order items are immutable snapshots** — later catalogue edits cannot change historical orders.

### Payment
`orderId, provider, providerOrderId, providerPaymentId, amountMinor, currency, status, signatureVerifiedAt, rawEvent (sanitised), failureReason`.
Indexes: `orderId`, `providerPaymentId` unique sparse.

### Review
`productId, userId, orderId (verified purchase), rating 1..5, title, body, images[], status[pending|approved|rejected], helpfulCount`.
Indexes: `productId+status`, `userId+productId` unique.

### Banner
`title, subtitle, ctaLabel, ctaHref, image, mobileImage, placement[hero|category|promo], order, startsAt, endsAt, isActive`.

### ReturnRequest
`orderId, itemIndex, userId, reason, details, status[requested|approved|rejected|completed], images[], refundId, decidedBy, decidedAt`.

### Refund
`returnId, orderId, paymentId, amountMinor, providerRefundId, status, notes`.

### Notification
`userId, type[order|payment|return|promo], title, body, href, readAt, channel[inapp|email|whatsapp]`.

### AdminUser
`userId(unique), permissions[], role, isActive, invitedBy, lastLoginAt`.

### AuditLog
`actorId, actorModel, action, entity, entityId, before, after, ip, userAgent, createdAt`.
Index: `actorId+createdAt`, `entity+entityId`.

### SiteSettings (singleton)
`storeName, currency, taxRateBps, shippingFeeMinor, freeShippingThresholdMinor, codEnabled, razorpayEnabled, whatsappNumber, announcement, social{}, seoDefaults{}, maintenanceMode`.

## Relationships

- `Product → Category[]`, `Collection[]`, `Gemstone[]`, `Metal[]` (refs; admin validates existence).
- `ProductVariant → Product`; `Inventory → Variant`; `Cart.items[].variantId → Variant`.
- `Order → User?`, `Order.items[].variantId → Variant` plus snapshot; `Payment → Order`; `ReturnRequest → Order`; `Refund → ReturnRequest`.
- Deletion is soft (`isActive=false`) for catalogue entities referenced by orders; hard delete only when no references exist.
