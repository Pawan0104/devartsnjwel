import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let app;
let db;
let models;
let cookies;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri('aurelia-test');
  process.env.JWT_SECRET = 'test-access-secret';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  process.env.NODE_ENV = 'test';

  app = (await import('../app.js')).default;
  db = await import('../config/db.js');
  models = await import('../models/index.js');
  await db.connectDB();

  const { OptionSet, Product, SiteSettings, User, AdminUser, Coupon, Inventory, ProductVariant } = models;
  await OptionSet.create([
    { key: 'metal', label: 'Metal', isRequired: true, values: [{ value: 'gold', label: 'Gold', priceAdjustmentMinor: 0 }] },
    { key: 'purity', label: 'Purity', isRequired: true, values: [{ value: '14k', label: '14K', multiplierBps: 10000 }] },
  ]);
  const product = await Product.create({
    title: 'Test Ring', slug: 'test-ring', sku: 'TEST-R1', description: 'A test ring',
    basePriceMinor: 100000, isActive: true, images: [{ url: 'https://example.test/ring.jpg' }],
    customization: { enabled: true, options: { metal: ['gold'], purity: ['14k'] } },
  });
  const variant = await ProductVariant.findOne({ productId: product._id });
  await SiteSettings.create({ key: 'site', taxRateBps: 1000, shippingFeeMinor: 5000, freeShippingThresholdMinor: 1000000, codEnabled: true });
  await Coupon.create({ code: 'SAVE10', type: 'percent', value: 1000, minSpendMinor: 0, maxDiscountMinor: 20000, usageLimit: 10, expiresAt: new Date(Date.now() + 86400000) });
  await User.create({ name: 'Admin', email: 'admin@test.dev', passwordHash: await (await import('bcryptjs')).default.hash('Admin@12345', 4), role: 'superadmin' });
  const adminUser = await User.findOne({ email: 'admin@test.dev' });
  await AdminUser.create({ userId: adminUser._id, role: 'superadmin', permissions: ['*'] });

  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: 'admin@test.dev', password: 'Admin@12345' });
  cookies = agent;
  globalThis.__variantId = variant?._id;
});

test.after(async () => {
  await db?.disconnectDB();
  await mongod?.stop();
});

test('guest cart validates configuration and recomputes price', async () => {
  const agent = request.agent(app);
  const quote = await agent.post('/api/products/' + (await models.Product.findOne())._id + '/quote')
    .send({ metal: 'gold', purity: '14k' });
  assert.equal(quote.status, 200);
  assert.equal(quote.body.data.unitPriceMinor, 100000);

  const bad = await agent.post('/api/products/' + (await models.Product.findOne())._id + '/quote')
    .send({ metal: 'platinum', purity: '14k' });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'INVALID_CONFIGURATION');

  const added = await agent.post('/api/cart/items').send({
    productId: String((await models.Product.findOne())._id),
    configuration: { metal: 'gold', purity: '14k' },
    quantity: 2,
    unitPriceMinor: 1, // client-supplied price must be ignored
  });
  assert.equal(added.status, 200);
  assert.equal(added.body.data.items[0].unitPriceMinor, 100000);
  assert.equal(added.body.data.pricing.subtotalMinor, 200000);
  assert.equal(added.body.data.pricing.taxMinor, 20000);
  assert.equal(added.body.data.pricing.totalMinor, 225000);
});

test('coupon applies server-side discount', async () => {
  const agent = request.agent(app);
  await agent.post('/api/cart/items').send({
    productId: String((await models.Product.findOne())._id),
    configuration: { metal: 'gold', purity: '14k' }, quantity: 1,
  });
  const applied = await agent.post('/api/cart/coupon').send({ code: 'SAVE10' });
  assert.equal(applied.status, 200);
  assert.equal(applied.body.data.pricing.discountMinor, 10000);
});

test('auth, registration and RBAC', async () => {
  const agent = request.agent(app);
  const registered = await agent.post('/api/auth/register').send({
    name: 'Customer', email: 'customer@test.dev', password: 'Password@123',
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.data.user.role, 'customer');

  const denied = await agent.get('/api/admin/dashboard');
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, 'FORBIDDEN');

  const adminDash = await cookies.get('/api/admin/dashboard');
  assert.equal(adminDash.status, 200);
  assert.ok(adminDash.body.data.stats);
});

test('COD order snapshots price and clears cart', async () => {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ name: 'Buyer', email: 'buyer@test.dev', password: 'Password@123' });
  await agent.post('/api/cart/items').send({
    productId: String((await models.Product.findOne())._id),
    configuration: { metal: 'gold', purity: '14k' }, quantity: 1,
  });
  const order = await agent.post('/api/orders').set('Idempotency-Key', 'test-key-1').send({
    shippingAddress: { label: 'home', line1: '12 MG Road', city: 'Bengaluru', state: 'KA', postalCode: '560001', country: 'India', phone: '9876543210' },
    billingSameAsShipping: true,
    paymentMethod: 'cod',
  });
  assert.equal(order.status, 201);
  assert.equal(order.body.data.items[0].unitPriceMinor, 100000);
  assert.equal(order.body.data.pricing.totalMinor, 115000);
  assert.equal(order.body.data.paymentStatus, 'pending');

  const duplicate = await agent.post('/api/orders').set('Idempotency-Key', 'test-key-1').send({
    shippingAddress: { label: 'home', line1: '12 MG Road', city: 'Bengaluru', state: 'KA', postalCode: '560001', country: 'India', phone: '9876543210' },
    billingSameAsShipping: true, paymentMethod: 'cod',
  });
  assert.equal(duplicate.body.data._id, order.body.data._id);

  const cart = await agent.get('/api/cart');
  assert.equal(cart.body.data.items.length, 0);

  const paid = await agent.post(`/api/payments/cod/${order.body.data._id}`);
  assert.equal(paid.status, 200);
  assert.equal(paid.body.data.paymentStatus, 'paid');
});
