import { useEffect, useState } from 'react';
import { useLang } from '../LangContext.jsx';
import { loadPlayPrices, buyOnPlay, syncPlayPurchases } from '../utils/playBilling.js';

// Paywall inside the Play build of the Android app. Payment goes through Google Play
// only (Play policy: no PayFast/Paystack and no links to them inside the app).
// Prices come from Google Play, so the learner sees exactly what Google will charge.

const PLANS = [
  { plan: 'monthly',      labelKey: 'pw_monthly',      noteKey: 'pw_monthly_note' },
  { plan: 'bundle',       labelKey: 'pw_bundle',       noteKey: 'pw_bundle_note', highlight: true },
  { plan: 'lifetime',     labelKey: 'pw_lifetime',     noteKey: 'pw_lifetime_note' },
  { plan: 'lifetime_pdp', labelKey: 'pw_lifetime_pdp', noteKey: 'pw_lifetime_pdp_note' },
];

export default function StorePaywall({ T, user, lockedLabel, onClose, onSignIn, onUnlocked }) {
  const { t } = useLang();
  const [prices, setPrices] = useState({});
  const [busy, setBusy] = useState(null); // plan id, or 'restore'
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let alive = true;
    loadPlayPrices().then((p) => { if (alive) setPrices(p); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function buy(plan) {
    if (!user) { onSignIn(); return; }
    setBusy(plan); setMsg('');
    try {
      const unlocked = await buyOnPlay(plan, user.id);
      if (unlocked) { onUnlocked(); return; }
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(null);
    }
  }

  async function restore() {
    if (!user) { onSignIn(); return; }
    setBusy('restore'); setMsg('');
    try {
      const n = await syncPlayPurchases({ all: true });
      if (n > 0) { onUnlocked(); return; }
      setMsg(t('pw_restore_none'));
    } catch {
      setMsg(t('pw_restore_none'));
    } finally {
      setBusy(null);
    }
  }

  const btn = (primary) => ({
    minHeight: 48, width: '100%', borderRadius: 12, cursor: 'pointer', fontWeight: 800, fontSize: 15,
    border: primary ? 'none' : `1px solid ${T.border}`,
    background: primary ? T.gold : 'transparent', color: primary ? '#060D07' : T.text,
  });

  return (
    <div style={{ background: T.surface, borderRadius: '20px 20px 0 0', padding: '22px 18px 18px', fontFamily: T.font }}>
      <div style={{ fontWeight: 800, fontSize: 20, color: T.text, marginBottom: 4 }}>
        {lockedLabel ? `${lockedLabel} ${t('pw_is_premium')}` : t('unlockAccess')}
      </div>
      <div style={{ color: T.dim, fontSize: 14, lineHeight: 1.5, marginBottom: 16 }}>{t('pw_sub')}</div>

      {!user && (
        <div style={{ background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 12, padding: 12, marginBottom: 14, fontSize: 13, color: T.text, lineHeight: 1.5 }}>
          {t('pw_signin_first')}
        </div>
      )}

      <div style={{ display: 'grid', gap: 10, marginBottom: 14 }}>
        {PLANS.map(({ plan, labelKey, noteKey, highlight }) => (
          <button
            key={plan}
            onClick={() => buy(plan)}
            disabled={!!busy}
            aria-busy={busy === plan}
            style={{
              minHeight: 64, width: '100%', textAlign: 'left', cursor: busy ? 'wait' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
              padding: '12px 14px', borderRadius: 14, color: T.text,
              background: highlight ? 'linear-gradient(160deg,#007A4D33,#007A4D0d)' : T.surfaceAlt,
              border: `1px solid ${highlight ? '#007A4D88' : T.border}`,
              opacity: busy && busy !== plan ? 0.6 : 1,
            }}
          >
            <span>
              <span style={{ display: 'block', fontWeight: 800, fontSize: 15 }}>{t(labelKey)}</span>
              <span style={{ display: 'block', fontSize: 12, color: T.dim, marginTop: 2 }}>{t(noteKey)}</span>
            </span>
            <span style={{ fontWeight: 800, fontSize: 15, color: T.gold, whiteSpace: 'nowrap' }}>
              {busy === plan ? t('pw_working') : (prices[plan] || t('pw_price_in_play'))}
            </span>
          </button>
        ))}
      </div>

      {msg && <div role="status" style={{ fontSize: 13, color: T.text, background: T.surfaceAlt, borderRadius: 10, padding: 10, marginBottom: 12, lineHeight: 1.5 }}>{msg}</div>}

      {!user
        ? <button onClick={onSignIn} style={{ ...btn(true), marginBottom: 10 }}>{t('pw_signin_btn')}</button>
        : <button onClick={restore} disabled={!!busy} style={{ ...btn(false), marginBottom: 10 }}>{busy === 'restore' ? t('pw_working') : t('pw_restore')}</button>}
      <button onClick={onClose} style={btn(false)}>{t('maybeLater')}</button>

      <p style={{ fontSize: 11, color: T.dim, lineHeight: 1.5, marginTop: 12, textAlign: 'center' }}>{t('pw_legal')}</p>
    </div>
  );
}
