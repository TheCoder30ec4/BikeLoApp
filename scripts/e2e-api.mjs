#!/usr/bin/env node
// Staging API checks for CI. Never prints secret values.
//   node scripts/e2e-api.mjs smoke              login as QA user + admin, assert the shapes the app relies on
//   node scripts/e2e-api.mjs cleanup <email>    as admin, delete the throwaway signup user (and its submissions)
// Env: STAGING_API_URL, QA_USER_EMAIL, QA_USER_PASSWORD, QA_ADMIN_EMAIL, QA_ADMIN_PASSWORD
import assert from 'node:assert/strict';

const need = (k) => {
  // Plain Node script, not bundled by Expo, so dynamic env access is fine here.
  // eslint-disable-next-line expo/no-dynamic-env-var
  const v = process.env[k];
  if (!v) throw new Error(`missing env ${k}`);
  return v;
};
const BASE = need('STAGING_API_URL').replace(/\/+$/, '');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : undefined };
}

async function login(emailKey, passKey) {
  const r = await call('POST', '/auth/login', { body: { email: need(emailKey), password: need(passKey) } });
  assert.equal(r.status, 200, `login for ${emailKey} returned ${r.status}`);
  assert.equal(typeof r.data.access_token, 'string');
  assert.equal(typeof r.data.refresh_token, 'string');
  return r.data.access_token;
}

async function smoke() {
  const h = await call('GET', '/healthz');
  assert.equal(h.status, 200, `/healthz returned ${h.status}`);

  const bikes = await call('GET', '/bikes/');
  assert.equal(bikes.status, 200, `/bikes/ returned ${bikes.status}`);
  assert.ok(Array.isArray(bikes.data), '/bikes/ is not an array');
  for (const b of bikes.data) {
    assert.match(b.id, UUID, 'bike id is not a uuid');
    assert.equal(typeof b.price, 'number');
    assert.ok(Array.isArray(b.images), 'bike.images is not an array');
    for (const img of b.images) {
      assert.equal(typeof img.id, 'number');
      assert.ok(img.url.startsWith('/'), `image url is not relative: ${img.url}`);
    }
  }
  const withTwo = bikes.data.filter((b) => b.images.length >= 2).length;
  console.log(`bikes: ${bikes.data.length} (with >= 2 photos: ${withTwo})`);
  if (bikes.data.length === 0 || bikes.data[0].images.length < 2) {
    console.log('warning: admin_edit_bike expects the first bike to have >= 2 photos');
  }

  const userToken = await login('QA_USER_EMAIL', 'QA_USER_PASSWORD');
  const me = await call('GET', '/users/me', { token: userToken });
  assert.equal(me.status, 200, `/users/me (user) returned ${me.status}`);
  assert.equal(typeof me.data.id, 'number');
  assert.equal(me.data.status, 'active', 'QA user is not active');

  const adminToken = await login('QA_ADMIN_EMAIL', 'QA_ADMIN_PASSWORD');
  const admin = await call('GET', '/users/me', { token: adminToken });
  assert.equal(admin.status, 200, `/users/me (admin) returned ${admin.status}`);
  assert.equal(admin.data.role, 'admin', 'QA admin does not have the admin role');
  console.log('smoke: ok');
}

async function cleanup(email) {
  if (!email) throw new Error('usage: cleanup <email>');
  const token = await login('QA_ADMIN_EMAIL', 'QA_ADMIN_PASSWORD');
  const users = await call('GET', '/users', { token });
  assert.equal(users.status, 200, `/users returned ${users.status}`);
  const target = users.data.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!target) {
    console.log('cleanup: signup user not found (nothing to delete)');
    return;
  }
  assert.notEqual(target.role, 'admin', 'refusing to delete an admin');
  const del = await call('DELETE', `/users/${target.id}`, { token });
  assert.ok(del.status === 200 || del.status === 204, `delete returned ${del.status}`);
  console.log('cleanup: signup user deleted');
}

const [mode, arg] = process.argv.slice(2);
try {
  if (mode === 'smoke') await smoke();
  else if (mode === 'cleanup') await cleanup(arg);
  else throw new Error('usage: e2e-api.mjs smoke | cleanup <email>');
} catch (e) {
  console.error(`e2e-api ${mode}: ${e.message}`);
  process.exit(1);
}
