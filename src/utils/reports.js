/**
 * Content reports and blocking.
 *
 * Reports go to the Mirembe feedback endpoint (the same inbox as the in-app Feedback
 * button). It is public, anonymous and rate limited; no name or email is sent.
 * Blocking is kept on the phone: it hides everything written by that account.
 */
export const REPORT_ENDPOINT = 'https://jarvis.mirembemuse.co.za/api/engineering/feedback';
export const REPORT_EMAIL = 'hello@creativelynanda.co.za';

const BLOCK_KEY = 'k53_blocked_authors';

export async function sendReport({ what, reason, details }) {
  const content = `[CONTENT REPORT] ${what}\nReason: ${reason}\n${details || ''}`.slice(0, 2000);
  const res = await fetch(REPORT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_name: 'k53drillmaster', feedback_type: 'bug', content }),
  });
  if (!res.ok) throw new Error(`report failed: ${res.status}`);
}

export function getBlocked() {
  try { return JSON.parse(localStorage.getItem(BLOCK_KEY) || '[]'); } catch { return []; }
}

/** Block an author (their user id). Falls back to the post id when there is no author. */
export function blockAuthor(key) {
  const next = Array.from(new Set([...getBlocked(), key])).slice(-500);
  try { localStorage.setItem(BLOCK_KEY, JSON.stringify(next)); } catch {}
  return next;
}

export function isBlocked(blocked, authorId, postId) {
  return blocked.includes(authorId || postId);
}
