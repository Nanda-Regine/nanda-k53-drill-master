// node --test tests/  — Google Play Billing (no network: fake Google + in-memory Supabase).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { syncPlayPurchase, parseRtdn, _resetTokenCache, PLAY_PACKAGE } from '../api/play-billing.js';
import { handleVerify } from '../api/play-billing-verify.js';
import { handleRtdn } from '../api/play-billing-rtdn.js';

const DAY = 864e5;
const NOW = Date.parse('2026-12-29T10:00:00Z');
const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';

// A real RSA key so the JWT signing path runs for real.
const kp = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', kp.privateKey)).toString('base64');
const SA = JSON.stringify({ client_email: 'play@test.iam.gserviceaccount.com', private_key: `-----BEGIN PRIVATE KEY-----\n${der}\n-----END PRIVATE KEY-----\n` });

// ── In-memory Supabase with just the builder calls the code uses ────────────────
function fakeDb(seed = {}) {
  const tables = { play_purchases: [...(seed.play_purchases || [])], subscribers: [...(seed.subscribers || [])] };
  const keyOf = { play_purchases: 'purchase_token', subscribers: 'user_id' };
  function query(name) {
    const filters = [];
    const q = {
      select() { return q; },
      eq(col, val) { filters.push((r) => r[col] === val); return q; },
      is(col, val) { filters.push((r) => (r[col] ?? null) === val); return q; },
      rows() { return tables[name].filter((r) => filters.every((f) => f(r))); },
      maybeSingle: async () => ({ data: q.rows()[0] || null, error: null }),
      then(ok, bad) { return Promise.resolve({ data: q.rows(), error: null }).then(ok, bad); },
      upsert: async (row) => {
        const k = keyOf[name];
        const i = tables[name].findIndex((r) => r[k] === row[k]);
        if (i >= 0) tables[name][i] = { ...tables[name][i], ...row }; else tables[name].push({ ...row });
        return { error: null };
      },
      update(patch) {
        return { eq: async (col, val) => { tables[name].forEach((r, i) => { if (r[col] === val) tables[name][i] = { ...r, ...patch }; }); return { error: null }; } };
      },
    };
    return q;
  }
  return {
    tables,
    from: (name) => query(name),
    auth: { getUser: async (jwt) => (jwt === 'good-jwt' ? { data: { user: { id: U1, email: 'a@x.co' } }, error: null } : { data: { user: null }, error: { message: 'bad' } }) },
  };
}

// ── Fake Google ──────────────────────────────────────────────────────────────────
function fakeGoogle(purchases) {
  const calls = { acks: [], lookups: 0 };
  const fetchImpl = async (url, init = {}) => {
    const u = String(url);
    const json = (status, body) => ({ ok: status < 300, status, json: async () => body });
    if (u === 'https://oauth2.googleapis.com/token') {
      assert.match(String(init.body), /assertion=[\w-]+\.[\w-]+\.[\w-]+/);
      return json(200, { access_token: 'g-token', expires_in: 3600 });
    }
    assert.equal(init.headers.authorization, 'Bearer g-token');
    if (u.endsWith(':acknowledge')) { calls.acks.push(u); return json(204, null); }
    calls.lookups++;
    const token = decodeURIComponent(u.split('/tokens/')[1]);
    const p = purchases[token];
    if (!p) return json(404, {});
    if (u.includes('/subscriptionsv2/') !== (p.kind === 'subs')) return json(404, {});
    return json(200, p.body);
  };
  return { fetchImpl, calls };
}

const sub = (productId, state, expiryMs, stamped, ack = false) => ({
  kind: 'subs',
  body: {
    subscriptionState: state,
    acknowledgementState: ack ? 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' : 'ACKNOWLEDGEMENT_STATE_PENDING',
    lineItems: [{ productId, expiryTime: new Date(expiryMs).toISOString() }],
    externalAccountIdentifiers: stamped ? { obfuscatedExternalAccountId: stamped } : undefined,
    latestOrderId: 'GPA.1',
  },
});
const inapp = (purchaseState, stamped, ack = 0) => ({
  kind: 'inapp',
  body: { purchaseState, acknowledgementState: ack, obfuscatedExternalAccountId: stamped, orderId: 'GPA.2' },
});

beforeEach(() => _resetTokenCache());

test('monthly subscription: verified, acknowledged, learner gets the monthly plan to Google\'s expiry', async () => {
  const db = fakeDb();
  const g = fakeGoogle({ t1: sub('k53_monthly', 'SUBSCRIPTION_STATE_ACTIVE', NOW + 30 * DAY, U1) });
  const r = await syncPlayPurchase({ supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 't1', productId: 'k53_monthly', userId: U1 });
  assert.deepEqual(r, { ok: true, plan: 'monthly' });
  assert.equal(g.calls.acks.length, 1);
  const s = db.tables.subscribers[0];
  assert.equal(s.plan, 'monthly');
  assert.equal(s.source, 'google_play');
  assert.equal(Date.parse(s.expires_at), NOW + 30 * DAY);
});

test('lifetime pass (one-time product) grants lifetime and is acknowledged', async () => {
  const db = fakeDb();
  const g = fakeGoogle({ t2: inapp(0, U1) });
  const r = await syncPlayPurchase({ supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 't2', productId: 'k53_lifetime', userId: U1 });
  assert.equal(r.plan, 'lifetime');
  assert.match(g.calls.acks[0], /\/products\/k53_lifetime\/tokens\/t2:acknowledge$/);
  assert.ok(Date.parse(db.tables.subscribers[0].expires_at) > NOW + 19 * 365 * DAY);
});

test('pending lifetime payment does not unlock and is not acknowledged', async () => {
  const db = fakeDb();
  const g = fakeGoogle({ t3: inapp(2, U1) });
  const r = await syncPlayPurchase({ supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 't3', productId: 'k53_lifetime', userId: U1 });
  assert.equal(r.plan, 'free');
  assert.equal(g.calls.acks.length, 0);
  assert.equal(db.tables.subscribers.length, 0);
});

test('purchase stamped for another learner is refused (shared phones)', async () => {
  const db = fakeDb();
  const g = fakeGoogle({ t4: sub('k53_monthly', 'SUBSCRIPTION_STATE_ACTIVE', NOW + 30 * DAY, U2) });
  await assert.rejects(
    syncPlayPurchase({ supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 't4', productId: 'k53_monthly', userId: U1 }),
    (e) => e.status === 409);
  assert.equal(db.tables.subscribers.length, 0);
});

test('a better running web plan is never downgraded by a Play purchase', async () => {
  const db = fakeDb({ subscribers: [{ user_id: U1, plan: 'lifetime', expires_at: new Date(NOW + 5000 * DAY).toISOString(), status: 'active', source: 'payfast' }] });
  const g = fakeGoogle({ t5: sub('k53_monthly', 'SUBSCRIPTION_STATE_ACTIVE', NOW + 30 * DAY, U1) });
  await syncPlayPurchase({ supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 't5', productId: 'k53_monthly', userId: U1 });
  assert.equal(db.tables.subscribers[0].plan, 'lifetime');
  assert.equal(db.tables.subscribers[0].source, 'payfast');
  assert.equal(db.tables.play_purchases.length, 1); // still recorded, so it applies when the web plan ends
});

test('refund of a lifetime pass (via notification) ends Play access', async () => {
  const db = fakeDb();
  const purchases = { t6: inapp(0, U1) };
  const g = fakeGoogle(purchases);
  const deps = { supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW };
  await syncPlayPurchase(deps, { purchaseToken: 't6', productId: 'k53_lifetime', userId: U1 });
  assert.equal(db.tables.subscribers[0].status, 'active');
  purchases.t6 = inapp(1, U1, 1); // Google now reports it cancelled
  const r = await syncPlayPurchase({ ...deps, now: NOW + DAY }, { purchaseToken: 't6' }); // RTDN: no user, no product
  assert.equal(r.plan, 'free');
  assert.equal(db.tables.subscribers[0].status, 'cancelled');
  assert.ok(Date.parse(db.tables.subscribers[0].expires_at) <= NOW + DAY);
});

test('expired subscription lapses only Play-granted access', async () => {
  const db = fakeDb();
  const purchases = { t7: sub('k53_three_months', 'SUBSCRIPTION_STATE_ACTIVE', NOW + 90 * DAY, U1) };
  const g = fakeGoogle(purchases);
  const deps = { supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW };
  await syncPlayPurchase(deps, { purchaseToken: 't7', productId: 'k53_three_months', userId: U1 });
  assert.equal(db.tables.subscribers[0].plan, 'bundle');
  purchases.t7 = sub('k53_three_months', 'SUBSCRIPTION_STATE_EXPIRED', NOW + 90 * DAY, U1, true);
  await syncPlayPurchase({ ...deps, now: NOW + 91 * DAY }, { purchaseToken: 't7' });
  assert.equal(db.tables.subscribers[0].status, 'cancelled');
});

test('cancelled-but-paid subscription keeps access until expiry', async () => {
  const db = fakeDb();
  const g = fakeGoogle({ t8: sub('k53_monthly', 'SUBSCRIPTION_STATE_CANCELED', NOW + 10 * DAY, U1, true) });
  const r = await syncPlayPurchase({ supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 't8', productId: 'k53_monthly', userId: U1 });
  assert.equal(r.plan, 'monthly');
  assert.equal(g.calls.acks.length, 0); // already acknowledged
});

test('unknown product id is rejected before calling Google', async () => {
  const g = fakeGoogle({});
  await assert.rejects(
    syncPlayPurchase({ supabase: fakeDb(), fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW }, { purchaseToken: 'x', productId: 'free_money', userId: U1 }),
    (e) => e.status === 400);
  assert.equal(g.calls.lookups, 0);
});

// ── Handlers ─────────────────────────────────────────────────────────────────────
function fakeRes() {
  const r = { statusCode: 200, headers: {}, body: undefined };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => r;
  return r;
}

test('verify: no sign-in -> 401; signed in -> plan from the session user, not the body', async () => {
  const db = fakeDb();
  const g = fakeGoogle({ t9: sub('k53_monthly', 'SUBSCRIPTION_STATE_ACTIVE', NOW + 30 * DAY, null) });
  const deps = { supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW };
  const noAuth = fakeRes();
  await handleVerify({ method: 'POST', headers: {}, body: { purchaseToken: 't9', productId: 'k53_monthly' } }, noAuth, deps);
  assert.equal(noAuth.statusCode, 401);
  const ok = fakeRes();
  await handleVerify({ method: 'POST', headers: { authorization: 'Bearer good-jwt', origin: 'https://localhost' }, body: { purchaseToken: 't9', productId: 'k53_monthly', userId: U2 } }, ok, deps);
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.headers['Access-Control-Allow-Origin'], 'https://localhost');
  assert.equal(db.tables.subscribers[0].user_id, U1);
});

test('verify: preflight from the app origin is allowed; unknown origins get no CORS header', async () => {
  const pre = fakeRes();
  await handleVerify({ method: 'OPTIONS', headers: { origin: 'https://localhost' } }, pre, {});
  assert.equal(pre.statusCode, 204);
  assert.match(pre.headers['Access-Control-Allow-Headers'], /authorization/);
  const evil = fakeRes();
  await handleVerify({ method: 'OPTIONS', headers: { origin: 'https://evil.example' } }, evil, {});
  assert.equal(evil.headers['Access-Control-Allow-Origin'], undefined);
});

const push = (note) => ({ message: { data: Buffer.from(JSON.stringify(note)).toString('base64') } });

test('rtdn: wrong secret -> 401; renewal syncs; test notification ignored', async () => {
  const db = fakeDb({ play_purchases: [{ purchase_token: 'r1', user_id: U1, product_id: 'k53_monthly', kind: 'subs', state: 'SUBSCRIPTION_STATE_ACTIVE' }] });
  const g = fakeGoogle({ r1: sub('k53_monthly', 'SUBSCRIPTION_STATE_ACTIVE', NOW + 60 * DAY, U1, true) });
  const deps = { supabase: db, fetchImpl: g.fetchImpl, serviceAccountJson: SA, now: NOW, rtdnSecret: 's3cret' };
  const bad = fakeRes();
  await handleRtdn({ method: 'POST', query: { secret: 'nope' }, body: {} }, bad, deps);
  assert.equal(bad.statusCode, 401);
  const renew = fakeRes();
  await handleRtdn({ method: 'POST', query: { secret: 's3cret' }, body: push({ packageName: PLAY_PACKAGE, subscriptionNotification: { purchaseToken: 'r1', notificationType: 2 } }) }, renew, deps);
  assert.equal(renew.statusCode, 200);
  assert.equal(Date.parse(db.tables.subscribers[0].expires_at), NOW + 60 * DAY);
  const t = fakeRes();
  await handleRtdn({ method: 'POST', query: { secret: 's3cret' }, body: push({ packageName: PLAY_PACKAGE, testNotification: { version: '1.0' } }) }, t, deps);
  assert.equal(t.body.ignored, true);
});

test('parseRtdn ignores other packages and junk', () => {
  assert.equal(parseRtdn(push({ packageName: 'co.za.other', subscriptionNotification: { purchaseToken: 'x' } })), null);
  assert.equal(parseRtdn({ message: { data: '!!!' } }), null);
  assert.deepEqual(parseRtdn(push({ packageName: PLAY_PACKAGE, oneTimeProductNotification: { purchaseToken: 'p', sku: 'k53_lifetime' } })), { token: 'p', productId: 'k53_lifetime' });
});
