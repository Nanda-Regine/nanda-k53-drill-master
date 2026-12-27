import { useState, useEffect, useRef } from 'react';
import { T } from '../theme.js';

// ── Legal document content ────────────────────────────────────────────────────

// Privacy, terms, refunds, deletion and accessibility live as public pages in /public
// (reachable without the app, and the URLs Google Play and PayFast ask for). The company
// PAIA manual lives on the Mirembe Muse legal hub. Only the educational disclaimer stays here.

const DISCLAIMER = `EDUCATIONAL DISCLAIMER
K53 Drill Master — Mirembe Muse (Pty) Ltd
Last updated: 10 July 2026

K53 Drill Master is an independent product and is NOT affiliated with, endorsed by, or officially associated with:
   · The South African Department of Transport
   · The Department of the Licensing, Testing and Registration (DLTC)
   · Any provincial or municipal driving licence testing centre
   · The South African National Roads Agency (SANRAL)
   · Any other government body

CONTENT SOURCES
Questions and content are based on publicly available official materials:
   · The K53 Learner's Manual (as published by the Department of Transport)
   · The South African Road Traffic Signs Manual (SARTSM)
   · The National Road Traffic Act 93 of 1996 and its regulations

Our questions are audited against the official Rules of the Road, the K53 vehicle-controls manual and the SARTSM road-sign standard. While we take care to ensure accuracy, we make no warranty that the content precisely mirrors current official examination content. Learners should always study the official DLTC manuals.

NO PASS GUARANTEE
Use of this application does not guarantee a pass in your official learner's licence examination.

CONTENT ACCURACY
If you believe any question or answer contains an error, please contact us at hello@creativelynanda.co.za and we will review it promptly.`;

// ─────────────────────────────────────────────────────────────────────────────

function LegalModal({ title, content, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); previous?.focus?.(); };
  }, [onClose]);

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 9990, display: 'flex', alignItems: 'flex-end' }}>
      <div role="dialog" aria-modal="true" aria-labelledby="legal-modal-title" onClick={e => e.stopPropagation()} style={{ background: T.surface, borderRadius: '20px 20px 0 0', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 20px 14px', borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
          <h2 id="legal-modal-title" style={{ margin: 0, fontWeight: 700, fontSize: 16, color: T.text, fontFamily: T.font }}>{title}</h2>
          <button ref={closeRef} onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', color: T.text, fontSize: 26, cursor: 'pointer', lineHeight: 1, minWidth: 44, minHeight: 44 }}><span aria-hidden="true">×</span></button>
        </div>
        <div style={{ overflowY: 'auto', padding: '18px 20px 48px', flex: 1, WebkitOverflowScrolling: 'touch' }}>
          <pre style={{ fontFamily: T.font, fontSize: 12.5, color: T.dim, whiteSpace: 'pre-wrap', lineHeight: 1.8, margin: 0 }}>{content}</pre>
        </div>
        <div style={{ flexShrink: 0, padding: '12px 20px 20px', borderTop: `1px solid ${T.border}` }}>
          <button onClick={onClose}
            style={{ width: '100%', padding: '12px', minHeight: 48, background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 12, color: T.text, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: T.font }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const LEGAL_LINKS = [
  { href: '/privacy.html',        label: 'Privacy Policy (POPIA)' },
  { href: '/terms.html',          label: 'Terms of Service' },
  { href: '/refunds.html',        label: 'Refunds and cancellations' },
  { href: '/delete-account.html', label: 'Delete my account' },
  { href: '/accessibility.html',  label: 'Accessibility' },
  { href: 'https://mirembemuse.co.za/legal/paia', label: 'PAIA manual', external: true },
];

const linkStyle = { color: T.dim, fontSize: 11, fontFamily: T.font, textDecoration: 'underline', padding: '10px 0', display: 'inline-block' };

export default function Footer() {
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  return (
    <>
      <footer style={{ padding: '28px 20px 36px', borderTop: `1px solid ${T.border}`, textAlign: 'center' }}>
        {/* Built by */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, color: T.dim, fontFamily: T.font, marginBottom: 4, letterSpacing: 0.5, textTransform: 'uppercase' }}>Built by</div>
          <a href="https://creativelynanda.co.za" target="_blank" rel="noopener noreferrer"
            style={{ color: T.gold, fontWeight: 700, fontSize: 14, fontFamily: T.font, textDecoration: 'none', display: 'block', marginBottom: 1 }}>
            Nandawula Kabali-Kagwa
          </a>
          <div style={{ fontSize: 11, color: T.dim, fontFamily: T.font, marginBottom: 10 }}>Mirembe Muse (Pty) Ltd · East London, SA</div>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 16px' }}>
            <a href="https://creativelynanda.co.za" target="_blank" rel="noopener noreferrer"
              style={{ color: T.dim, fontSize: 11, fontFamily: T.font, textDecoration: 'none', padding: '10px 0' }}>
              <span aria-hidden="true">🌐 </span>creativelynanda.co.za
            </a>
            <a href="mailto:hello@creativelynanda.co.za"
              style={{ color: T.dim, fontSize: 11, fontFamily: T.font, textDecoration: 'none', padding: '10px 0' }}>
              <span aria-hidden="true">✉ </span>hello@creativelynanda.co.za
            </a>
          </div>
        </div>

        {/* Legal links */}
        <nav aria-label="Legal" style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 14px', marginBottom: 10 }}>
          {LEGAL_LINKS.map(l => (
            <a key={l.href} href={l.href} style={linkStyle} {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
              {l.label}
            </a>
          ))}
          <button onClick={() => setShowDisclaimer(true)}
            style={{ ...linkStyle, background: 'none', border: 'none', cursor: 'pointer' }}>
            Disclaimer
          </button>
        </nav>

        <div style={{ fontSize: 11, color: T.dim, fontFamily: T.font, lineHeight: 1.6 }}>
          © 2026 Mirembe Muse (Pty) Ltd, reg. no. 2025/628184/07 · POPIA reg. 2026-005658 · K53 Drill Master
          <br />Not affiliated with the SA Dept. of Transport or DLTC
        </div>
      </footer>

      {showDisclaimer && <LegalModal title="Disclaimer" content={DISCLAIMER} onClose={() => setShowDisclaimer(false)} />}
    </>
  );
}
