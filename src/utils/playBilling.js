/**
 * Google Play Billing inside the Android app (Capacitor + @capgo/native-purchases).
 *
 * Flow: learner signs in -> taps a plan -> Google Play takes payment -> the app sends
 * the purchase token to /api/play-billing/verify -> the server checks it with Google,
 * acknowledges it and writes the plan to `subscribers` -> the app re-reads its plan.
 * The app never acknowledges by itself: if the server never confirms, Google refunds
 * the learner after 3 days, so nobody pays for access they did not get.
 *
 * Product ids and base plans must match Play Console (docs/STORE-READINESS.md).
 * The AppGallery build sets VITE_APP_STORE=appgallery: no Google billing there.
 */
import { Capacitor } from '@capacitor/core';
import { apiBase } from './runtime.js';
import { supabase } from '../supabase.js';

export const PLAY_PLANS = {
  monthly:      { productId: 'k53_monthly',      type: 'subs',  basePlan: 'monthly' },
  bundle:       { productId: 'k53_three_months', type: 'subs',  basePlan: 'three-months' },
  lifetime:     { productId: 'k53_lifetime',     type: 'inapp' },
  lifetime_pdp: { productId: 'k53_lifetime_pdp', type: 'inapp' },
};

const PRODUCT_TO_PLAN = Object.fromEntries(Object.entries(PLAY_PLANS).map(([plan, p]) => [p.productId, plan]));

/** True only in the Play build of the Android app. */
export function hasPlayBilling() {
  try {
    return Capacitor.isNativePlatform()
      && Capacitor.getPlatform() === 'android'
      && import.meta.env.VITE_APP_STORE !== 'appgallery';
  } catch { return false; }
}

let pluginPromise = null;
async function plugin() {
  if (!pluginPromise) {
    pluginPromise = import('@capgo/native-purchases').then((m) => m.NativePurchases);
  }
  return pluginPromise;
}

async function accessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

/** Ask our server to check a purchase with Google and unlock it. Returns the plan or throws. */
async function verifyWithServer(purchaseToken, productId) {
  const jwt = await accessToken();
  if (!jwt) throw new Error('Please sign in first.');
  const res = await fetch(`${apiBase()}/api/play-billing/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${jwt}` },
    body: JSON.stringify({ purchaseToken, productId }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw new Error(body.error || 'We could not confirm the purchase yet. Tap Restore purchases in a minute.');
  return body.plan;
}

/** Local prices from Google Play, e.g. { monthly: 'R 29,00', lifetime: 'R 149,00' }. Empty on failure. */
export async function loadPlayPrices() {
  if (!hasPlayBilling()) return {};
  const P = await plugin();
  const { isBillingSupported } = await P.isBillingSupported();
  if (!isBillingSupported) return {};
  const prices = {};
  for (const type of ['subs', 'inapp']) {
    const ids = Object.values(PLAY_PLANS).filter((p) => p.type === type).map((p) => p.productId);
    try {
      // One call at a time: the plugin warns against parallel product lookups.
      const { products } = await P.getProducts({ productIdentifiers: ids, productType: type });
      for (const prod of products || []) {
        const plan = PRODUCT_TO_PLAN[prod.identifier] || Object.keys(PLAY_PLANS).find((k) => PLAY_PLANS[k].basePlan === prod.identifier);
        if (plan && prod.priceString && !prices[plan]) prices[plan] = prod.priceString;
      }
    } catch { /* products not live yet: the paywall shows "Price shown in Google Play" */ }
  }
  return prices;
}

/**
 * Buy a plan with Google Play. userId is stamped on the purchase (Google's
 * obfuscated account id) so it can never be moved to another learner.
 * Returns the plan the server unlocked, or null if the learner cancelled.
 */
export async function buyOnPlay(plan, userId) {
  const item = PLAY_PLANS[plan];
  if (!item) throw new Error('Unknown plan');
  if (!userId) throw new Error('Please sign in first.');
  const P = await plugin();
  let tx;
  try {
    tx = await P.purchaseProduct({
      productIdentifier: item.productId,
      productType: item.type,
      ...(item.type === 'subs' ? { planIdentifier: item.basePlan } : {}),
      appAccountToken: userId,
      isConsumable: false,
      autoAcknowledgePurchases: false,
    });
  } catch (err) {
    const msg = String((err && err.message) || err || '');
    if (/cancel/i.test(msg)) return null;
    throw new Error('Google Play could not finish the payment. You were not charged.');
  }
  if (!tx || !tx.purchaseToken) throw new Error('Google Play did not return a purchase.');
  if (tx.purchaseState === '0') {
    throw new Error('Your payment is pending with Google Play. Your plan opens as soon as it clears.');
  }
  return verifyWithServer(tx.purchaseToken, tx.productIdentifier || item.productId);
}

/**
 * Send this Google account's purchases to the server. With all=false only purchases
 * the server has not acknowledged yet are sent (quiet check on sign-in); all=true is
 * the Restore purchases button. Returns the number of purchases confirmed.
 */
export async function syncPlayPurchases({ all = false } = {}) {
  if (!hasPlayBilling() || !(await accessToken())) return 0;
  const P = await plugin();
  let confirmed = 0;
  for (const type of ['subs', 'inapp']) {
    let purchases = [];
    try { ({ purchases = [] } = await P.getPurchases({ productType: type })); } catch { continue; }
    for (const tx of purchases) {
      if (!tx.purchaseToken || !PRODUCT_TO_PLAN[tx.productIdentifier]) continue;
      if (tx.purchaseState === '0') continue; // pending: nothing to unlock yet
      if (!all && tx.isAcknowledged) continue;
      try { await verifyWithServer(tx.purchaseToken, tx.productIdentifier); confirmed++; } catch { /* retried next launch */ }
    }
  }
  return confirmed;
}
