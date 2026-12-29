// Google Play Billing, server side, for the K53 DrillMaster Android app.
//
// Google is the source of truth: every purchase token (sent by the app after a
// purchase, or by a Real-time Developer Notification) is fetched again from the
// Google Play Developer API before access changes. The learner's access lives in
// `subscribers` (one row per user, already read by the app on sign-in);
// `play_purchases` maps purchase tokens to users so renewals and refunds find them.
//
// Secret (Worker secret, never in code): GOOGLE_PLAY_SERVICE_ACCOUNT_JSON — a
// service-account key invited in Play Console with "View financial data" and
// "Manage orders and subscriptions".
//
// Every function takes its dependencies (Supabase client, fetch, clock) so the
// tests in tests/play-billing.test.mjs run with no network.

export const PLAY_PACKAGE = 'za.co.k53drillmaster';

// Play Console product id -> the plan name the app and `subscribers` already use.
export const PLAY_PRODUCTS = {
  k53_monthly:      { plan: 'monthly',      kind: 'subs' },
  k53_three_months: { plan: 'bundle',       kind: 'subs' },
  k53_lifetime:     { plan: 'lifetime',     kind: 'inapp' },
  k53_lifetime_pdp: { plan: 'lifetime_pdp', kind: 'inapp' },
};

// Higher = more access. Lifetime + PDP includes everything below it.
const PLAN_RANK = { monthly: 1, bundle: 2, lifetime: 3, lifetime_pdp: 4, group: 4 };

// Lifetime passes get a far-future expiry, as api/checkout.js does for web buyers.
const LIFETIME_MS = 365 * 20 * 864e5;

const ENTITLED_SUB_STATES = new Set([
  'SUBSCRIPTION_STATE_ACTIVE',
  'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
  'SUBSCRIPTION_STATE_CANCELED', // will not renew, but paid up until expiry
]);

// products.get purchaseState
const INAPP_STATE = { 0: 'PURCHASED', 1: 'CANCELED', 2: 'PENDING' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PLAY_PACKAGE}/purchases`;

export class PlayError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// ── Google auth: service-account JWT signed with WebCrypto (works on Workers and Node) ──
let cachedToken = null;
export function _resetTokenCache() { cachedToken = null; }

const b64url = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64urlJson = (obj) => b64url(new TextEncoder().encode(JSON.stringify(obj)));

async function signRs256(unsigned, pem) {
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  return b64url(new Uint8Array(sig));
}

export async function googleAccessToken({ serviceAccountJson, fetchImpl = fetch, now = Date.now() }) {
  if (cachedToken && cachedToken.expiresAt > now + 60_000) return cachedToken.value;
  if (!serviceAccountJson) throw new PlayError(503, 'Play billing is not configured');
  const sa = JSON.parse(serviceAccountJson);
  const iat = Math.floor(now / 1000);
  const unsigned = `${b64urlJson({ alg: 'RS256', typ: 'JWT' })}.${b64urlJson({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat,
    exp: iat + 3600,
  })}`;
  const assertion = `${unsigned}.${await signRs256(unsigned, sa.private_key)}`;
  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
  });
  if (!res.ok) throw new PlayError(502, `Google sign-in failed (${res.status})`);
  const json = await res.json();
  cachedToken = { value: json.access_token, expiresAt: now + json.expires_in * 1000 };
  return json.access_token;
}

async function google(deps, path, method = 'GET') {
  const token = await googleAccessToken(deps);
  const res = await (deps.fetchImpl || fetch)(`${API}${path}`, { method, headers: { authorization: `Bearer ${token}` } });
  if (res.status === 404 || res.status === 410 || res.status === 400) throw new PlayError(400, 'Google does not know this purchase');
  if (!res.ok) throw new PlayError(502, `Google Play lookup failed (${res.status})`);
  return method === 'GET' ? res.json() : null;
}

// ── Read one purchase from Google, normalised ──────────────────────────────────
// Returns { productId, kind, state, expiry (ms|null), acknowledged, stampedUserId, orderId, linkedToken }
export async function fetchPurchase(deps, purchaseToken, productId) {
  const t = encodeURIComponent(purchaseToken);
  const product = productId ? PLAY_PRODUCTS[productId] : null;
  if (productId && !product) throw new PlayError(400, 'Unknown product');

  if (!product || product.kind === 'subs') {
    const s = await google(deps, `/subscriptionsv2/tokens/${t}`);
    const line = s.lineItems && s.lineItems[0];
    if (!line || !PLAY_PRODUCTS[line.productId]) throw new PlayError(400, 'Unknown product');
    const stamped = s.externalAccountIdentifiers && s.externalAccountIdentifiers.obfuscatedExternalAccountId;
    return {
      productId: line.productId,
      kind: 'subs',
      state: s.subscriptionState,
      expiry: line.expiryTime ? Date.parse(line.expiryTime) : null,
      acknowledged: s.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
      stampedUserId: stamped && UUID_RE.test(stamped) ? stamped : null,
      orderId: s.latestOrderId || null,
      linkedToken: s.linkedPurchaseToken || null,
    };
  }

  const p = await google(deps, `/products/${encodeURIComponent(productId)}/tokens/${t}`);
  const stamped = p.obfuscatedExternalAccountId;
  return {
    productId,
    kind: 'inapp',
    state: INAPP_STATE[p.purchaseState] || 'UNKNOWN',
    expiry: null,
    acknowledged: p.acknowledgementState === 1,
    stampedUserId: stamped && UUID_RE.test(stamped) ? stamped : null,
    orderId: p.orderId || null,
    linkedToken: null,
  };
}

async function acknowledge(deps, purchase, purchaseToken) {
  const kindPath = purchase.kind === 'subs' ? 'subscriptions' : 'products';
  // Google refunds unacknowledged purchases after 3 days, so a failure here must surface.
  await google(deps, `/${kindPath}/${encodeURIComponent(purchase.productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`, 'POST');
}

export function isLive(row, now) {
  if (row.kind === 'inapp') return row.state === 'PURCHASED';
  return ENTITLED_SUB_STATES.has(row.state) && (!row.expiry_time || Date.parse(row.expiry_time) > now);
}

function rowExpiry(row, now) {
  return row.kind === 'inapp' ? now + LIFETIME_MS : Date.parse(row.expiry_time);
}

/**
 * Verify a purchase token with Google and apply the access.
 * userId: the signed-in learner (from the app) or null (from a notification: owner looked up).
 */
export async function syncPlayPurchase(deps, { purchaseToken, productId = null, userId = null, email = null }) {
  const { supabase, now = Date.now() } = deps;
  if (!purchaseToken || typeof purchaseToken !== 'string' || purchaseToken.length > 4096) {
    throw new PlayError(400, 'Missing purchase token');
  }

  const { data: existing, error: readErr } = await supabase
    .from('play_purchases')
    .select('user_id, product_id, kind')
    .eq('purchase_token', purchaseToken)
    .is('deleted_at', null)
    .maybeSingle();
  if (readErr) throw new Error(`play_purchases read: ${readErr.message}`);

  if (existing && userId && existing.user_id !== userId) {
    throw new PlayError(409, 'This purchase belongs to another account');
  }

  const purchase = await fetchPurchase(deps, purchaseToken, productId || existing?.product_id || null);

  // The app stamps the buyer's user id on the purchase, so ownership never depends on
  // who happens to be signed in later (shared phones, family Google accounts).
  if (purchase.stampedUserId && userId && purchase.stampedUserId !== userId) {
    throw new PlayError(409, 'This purchase belongs to another account');
  }

  let ownerId = existing?.user_id || purchase.stampedUserId || userId;
  if (!ownerId && purchase.linkedToken) {
    const { data: linked } = await supabase
      .from('play_purchases').select('user_id').eq('purchase_token', purchase.linkedToken).maybeSingle();
    ownerId = linked?.user_id || null;
  }
  // A notification for a purchase the app has not reported yet: its verify call will sync it.
  if (!ownerId) return { ok: false, status: 202, error: 'Owner not yet known' };

  const row = {
    kind: purchase.kind,
    state: purchase.state,
    expiry_time: purchase.expiry ? new Date(purchase.expiry).toISOString() : null,
  };
  const entitled = isLive(row, now);

  if (entitled && !purchase.acknowledged) await acknowledge(deps, purchase, purchaseToken);

  const { error: upsertErr } = await supabase.from('play_purchases').upsert({
    user_id: ownerId,
    purchase_token: purchaseToken,
    product_id: purchase.productId,
    kind: purchase.kind,
    state: purchase.state,
    expiry_time: row.expiry_time,
    order_id: purchase.orderId,
    acknowledged: entitled || purchase.acknowledged,
    linked_purchase_token: purchase.linkedToken,
    updated_at: new Date(now).toISOString(),
  }, { onConflict: 'purchase_token' });
  if (upsertErr) throw new Error(`play_purchases upsert: ${upsertErr.message}`);

  const plan = await applyPlayAccess(deps, ownerId, email);
  return { ok: true, plan: plan || 'free' };
}

/**
 * Work out the learner's Play access from ALL their stored Play purchases (not just
 * the one being synced), so a late notification for a replaced token cannot drag the
 * plan back down. Never overrides a better, still-running PayFast/Paystack plan.
 * Returns the plan Play grants, or null.
 */
export async function applyPlayAccess(deps, userId, email = null) {
  const { supabase, now = Date.now() } = deps;
  const [{ data: rows, error: rowsErr }, { data: sub, error: subErr }] = await Promise.all([
    supabase.from('play_purchases')
      .select('purchase_token, product_id, kind, state, expiry_time, linked_purchase_token')
      .eq('user_id', userId)
      .is('deleted_at', null),
    supabase.from('subscribers')
      .select('plan, expires_at, status, source')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);
  if (rowsErr) throw new Error(`play_purchases read: ${rowsErr.message}`);
  if (subErr) throw new Error(`subscribers read: ${subErr.message}`);

  const list = rows || [];
  const replaced = new Set(list.map((r) => r.linked_purchase_token).filter(Boolean));
  let best = null;
  for (const r of list) {
    if (replaced.has(r.purchase_token) || !isLive(r, now)) continue;
    const product = PLAY_PRODUCTS[r.product_id];
    if (!product) continue;
    const cand = { plan: product.plan, expires: rowExpiry(r, now) };
    if (!best || PLAN_RANK[cand.plan] > PLAN_RANK[best.plan] ||
        (PLAN_RANK[cand.plan] === PLAN_RANK[best.plan] && cand.expires > best.expires)) best = cand;
  }

  const fromPlay = sub?.source === 'google_play';
  const subExpires = sub ? Date.parse(sub.expires_at) : 0;

  if (best) {
    const otherRunning = sub && !fromPlay && sub.status === 'active' && subExpires > now;
    if (otherRunning) {
      const r0 = PLAN_RANK[sub.plan] || 0, r1 = PLAN_RANK[best.plan];
      if (r0 > r1 || (r0 === r1 && subExpires >= best.expires)) return best.plan; // web plan is better: keep it
    }
    const expiresIso = new Date(best.expires).toISOString();
    if (fromPlay && sub.plan === best.plan && sub.status === 'active' && sub.expires_at === expiresIso) return best.plan;
    const update = {
      user_id: userId, plan: best.plan, expires_at: expiresIso, status: 'active',
      source: 'google_play', updated_at: new Date(now).toISOString(),
    };
    if (email) update.email = email;
    const { error } = await supabase.from('subscribers').upsert(update, { onConflict: 'user_id' });
    if (error) throw new Error(`subscribers upsert: ${error.message}`);
    return best.plan;
  }

  // Nothing live on Play: end access only if Play is what granted it (refund, lapse).
  if (fromPlay && sub.status === 'active') {
    const { error } = await supabase.from('subscribers').update({
      status: 'cancelled',
      expires_at: new Date(Math.min(subExpires, now)).toISOString(),
      cancelled_at: new Date(now).toISOString(),
      updated_at: new Date(now).toISOString(),
    }).eq('user_id', userId);
    if (error) throw new Error(`subscribers lapse: ${error.message}`);
  }
  return null;
}

/** Decode a Pub/Sub push body into { token, productId } or null when there is nothing to sync. */
export function parseRtdn(body) {
  const data = body && body.message && body.message.data;
  if (!data) return null;
  let note;
  try { note = JSON.parse(atob(data)); } catch { return null; }
  if (!note || note.packageName !== PLAY_PACKAGE) return null;
  if (note.subscriptionNotification?.purchaseToken) {
    return { token: note.subscriptionNotification.purchaseToken, productId: null };
  }
  if (note.oneTimeProductNotification?.purchaseToken) {
    return { token: note.oneTimeProductNotification.purchaseToken, productId: note.oneTimeProductNotification.sku || null };
  }
  if (note.voidedPurchaseNotification?.purchaseToken) {
    return { token: note.voidedPurchaseNotification.purchaseToken, productId: null, voided: true };
  }
  return null; // testNotification and anything else
}
