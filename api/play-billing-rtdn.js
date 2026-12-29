// POST /api/play-billing/rtdn?secret=PLAY_RTDN_SECRET — Google Play Real-time Developer
// Notifications, delivered by a Pub/Sub push subscription. Renewals, cancellations,
// refunds and lifetime-pass purchases all arrive here; each token is re-checked with
// Google before any access changes, so the message body itself is never trusted.
// 200 = handled or ignored; 5xx = Pub/Sub retries later.
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { syncPlayPurchase, parseRtdn, PlayError } from './play-billing.js';

function adminClient() {
  return createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

function sameSecret(given, expected) {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(expected || ''));
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export async function handleRtdn(req, res, deps) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!deps.rtdnSecret || !sameSecret(req.query && req.query.secret, deps.rtdnSecret)) {
    return res.status(401).json({ ok: false });
  }

  const note = parseRtdn(typeof req.body === 'object' ? req.body : null);
  if (!note) return res.status(200).json({ ok: true, ignored: true });

  try {
    const result = await syncPlayPurchase(deps, { purchaseToken: note.token, productId: note.productId });
    return res.status(200).json({ ok: true, plan: result.plan || null });
  } catch (err) {
    // Google says it does not know the token (test purchases, very old tokens): nothing to retry.
    if (err instanceof PlayError && err.status < 500) return res.status(200).json({ ok: true, ignored: true });
    console.error('[play-rtdn]', err && err.message);
    return res.status(500).json({ ok: false });
  }
}

export default async function handler(req, res) {
  return handleRtdn(req, res, {
    supabase: adminClient(),
    serviceAccountJson: process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON,
    rtdnSecret: process.env.PLAY_RTDN_SECRET,
  });
}
