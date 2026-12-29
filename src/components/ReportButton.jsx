import { useState } from 'react';
import { T } from '../theme.js';
import { sendReport, REPORT_EMAIL } from '../utils/reports.js';

// In-app report control for AI answers and community posts (store rules: a learner must be
// able to flag content without leaving the app). Reports reach the Mirembe feedback inbox.

const REASONS = [
  { id: 'wrong', label: 'Wrong or misleading' },
  { id: 'offensive', label: 'Offensive or unsafe' },
  { id: 'spam', label: 'Spam or scam' },
];

const linkBtn = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, padding: '0 6px',
  minHeight: 44, textDecoration: 'underline', fontFamily: 'inherit',
};

/**
 * what    - "AI answer", "post", "question", "tip"
 * details - plain text of what is being reported (question, answer, post id...)
 * onSent  - called once the report is accepted (e.g. to hide the content)
 * onBlock - optional: shows "Block this person", which hides all their posts on this phone
 */
export default function ReportButton({ what, details, onSent, onBlock }) {
  const [state, setState] = useState('idle'); // idle | choosing | sending | sent | error

  async function send(reason) {
    setState('sending');
    try {
      await sendReport({ what, reason, details });
      setState('sent');
      onSent?.();
    } catch {
      setState('error');
    }
  }

  if (state === 'sent') {
    return <div role="status" style={{ color: T.dim, fontSize: 12, padding: '10px 0' }}>Thank you. We will check this {what}.</div>;
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
      {state === 'idle' && (
        <button type="button" onClick={() => setState('choosing')} style={{ ...linkBtn, color: T.dim }}>
          Report this {what}
        </button>
      )}
      {state === 'choosing' && (
        <>
          <span style={{ color: T.dim, fontSize: 12 }}>What is wrong?</span>
          {REASONS.map((r) => (
            <button key={r.id} type="button" onClick={() => send(r.label)}
              style={{ minHeight: 44, padding: '0 12px', borderRadius: 22, border: `1px solid ${T.border}`, background: 'transparent', color: T.text, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
              {r.label}
            </button>
          ))}
          <button type="button" onClick={() => setState('idle')} style={{ ...linkBtn, color: T.dim }}>Cancel</button>
        </>
      )}
      {state === 'sending' && <span role="status" style={{ color: T.dim, fontSize: 12, padding: '10px 0' }}>Sending...</span>}
      {state === 'error' && (
        <span role="alert" style={{ color: T.text, fontSize: 12, padding: '10px 0' }}>
          Could not send. Email <a href={`mailto:${REPORT_EMAIL}?subject=K53%20content%20report`} style={{ color: T.gold }}>{REPORT_EMAIL}</a> or{' '}
          <button type="button" onClick={() => setState('choosing')} style={{ ...linkBtn, color: T.gold }}>try again</button>
        </span>
      )}
      {onBlock && state !== 'sending' && (
        <button type="button" onClick={onBlock} style={{ ...linkBtn, color: T.dim }}>Block this person</button>
      )}
    </div>
  );
}
