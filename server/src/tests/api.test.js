import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';

// Integration tests run only when RUN_DB_TESTS=true and MONGO_URI is configured.
// Seed that database first with `npm run seed`.
const enabled = process.env.RUN_DB_TESTS === 'true' && Boolean(process.env.MONGO_URI);

test('health endpoint responds', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'ok');
});

test('unknown route returns structured 404', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

test('catalogue endpoints require a configured database', { skip: !enabled }, async () => {
  await connectDB();
  const products = await request(app).get('/api/products?limit=4');
  assert.equal(products.status, 200);
  assert.ok(products.body.data.length > 0);

  const first = products.body.data[0];
  const quote = await request(app).post(`/api/products/${first._id}/quote`).send({});
  assert.equal(quote.status, 200);
  assert.ok(quote.body.data.unitPriceMinor >= first.basePriceMinor);

  const unauth = await request(app).get('/api/users/me/wishlist');
  assert.equal(unauth.status, 401);
  await disconnectDB();
});
