// POST /api/play-billing/verify — the Android app reports a Google Play purchase.
// Body: { purchaseToken, productId }. Header: Authorization: Bearer <Supabase access token>.
// The learner is taken from the verified Supabase session, never from the body.
import { createClient } from '@supabase/supabase-js';
import { syncPlayPurchase, PlayError } from './play-billing.js';

// The Capacitor shell's WebView origin, plus the site itself.
const ALLOWED_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'https://www.k53drillmaster.co.za',
  'https://k53drillmaster.co.za',
]);

function adminClient() {
  return createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export function corsHeaders(origin) {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export async function handleVerify(req, res, deps) {
  for (const [k, v] of Object.entries(corsHeaders(req.headers.origin))) res.setHeader(k, v);
  if (req.method === 'OPTIONS') return res.status(204).end();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const auth = req.headers.authorization || '';
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!jwt) return res.status(401).json({ ok: false, error: 'Please sign in first' });

  const { data: userData, error: userErr } = await deps.supabase.auth.getUser(jwt);
  const user = userData && userData.user;
  if (userErr || !user) return res.status(401).json({ ok: false, error: 'Please sign in again' });

  const body = typeof req.body === 'object' && req.body ? req.body : {};
  const purchaseToken = typeof body.purchaseToken === 'string' ? body.purchaseToken : '';
  const productId = typeof body.productId === 'string' ? body.productId : '';
  if (!purchaseToken || !productId) return res.status(400).json({ ok: false, error: 'Missing purchase details' });

  try {
    const result = await syncPlayPurchase(deps, { purchaseToken, productId, userId: user.id, email: user.email || null });
    if (!result.ok) return res.status(result.status).json(result);
    return res.status(200).json(result);
  } catch (err) {
    if (err instanceof PlayError) return res.status(err.status).json({ ok: false, error: err.message });
    console.error('[play-verify]', err && err.message);
    return res.status(500).json({ ok: false, error: 'Could not confirm the purchase. It will retry.' });
  }
}

export default async function handler(req, res) {
  return handleVerify(req, res, {
    supabase: adminClient(),
    serviceAccountJson: process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON,
  });
}
