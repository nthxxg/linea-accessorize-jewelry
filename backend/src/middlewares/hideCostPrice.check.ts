// Self-check for hiding costPrice (LQ-103). Real Express over HTTP, no DB. Run: npx tsx src/middlewares/hideCostPrice.check.ts
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Prisma } from '@prisma/client';
import { hideCostPrice } from './hideCostPrice.js';

const D = (n: number) => new Prisma.Decimal(n);
const body = {
  success: true,
  data: [{
    price: D(1_290_000),
    costPrice: D(500_000),
    createdAt: new Date(0),
    variants: [{ sku: 'A', costPrice: null }],
    items: [{ quantity: 2, costPrice: 1 }],
  }],
};
const hidden = {
  success: true,
  data: [{ price: '1290000', createdAt: '1970-01-01T00:00:00.000Z', variants: [{ sku: 'A' }], items: [{ quantity: 2 }] }],
};

const app = express();
app.use(hideCostPrice);
// Like verifyToken: req.user is set AFTER hideCostPrice has run
app.use((req, _res, next) => {
  const role = req.get('x-role');
  if (role) req.user = { userId: 'u', email: 'e', role };
  next();
});
app.get('/data', (_req, res) => { res.status(201).json(body); });
app.get('/null', (_req, res) => { res.status(202).json(null); });
app.get('/undefined', (_req, res) => { res.status(202).json(undefined); });
app.get('/error', (_req, res) => { res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' }); });

const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const { port } = server.address() as AddressInfo;

const get = async (path: string, role?: string) => {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { headers: role ? { 'x-role': role } : {} });
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8', `${path} ${role}`);
  return { status: res.status, text: await res.text() };
};

try {
  for (const role of [undefined, 'CUSTOMER']) {
    const res = await get('/data', role);
    assert.equal(res.status, 201);
    assert.deepEqual(JSON.parse(res.text), hidden); // Decimal and Date keep their format
  }
  for (const role of ['ADMIN', 'STAFF']) {
    const res = await get('/data', role);
    assert.equal(res.status, 201);
    assert.equal(res.text, JSON.stringify(body)); // unchanged
  }
  for (const role of [undefined, 'ADMIN']) {
    assert.deepEqual(await get('/null', role), { status: 202, text: 'null' });
    const error = await get('/error', role);
    assert.equal(error.status, 404);
    assert.equal(JSON.parse(error.text).message, 'Không tìm thấy sản phẩm');
  }
  // Guest and ADMIN (plain Express res.json) must give the same answer
  assert.deepEqual(await get('/undefined'), { status: 202, text: '' });
  assert.deepEqual(await get('/undefined', 'ADMIN'), { status: 202, text: '' });
} finally {
  server.close();
}
console.log('hideCostPrice.check: all assertions passed');
