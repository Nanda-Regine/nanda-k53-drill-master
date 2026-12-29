import { T } from "../theme.js";
import { openCheckout, isNative } from "../utils/runtime.js";
import { hasPlayBilling } from "../utils/playBilling.js";

// ── FreemiumGate modal ────────────────────────────────────────────────────────
// Props:
//   onClose  – called when user clicks "Maybe Tomorrow"
//   onUpgrade – called when user clicks "Unlock Unlimited" (optional, defaults to pricing page)

export default function FreemiumGate({ onClose, onUpgrade }) {
  const goCheckout = (plan) => {
    if (onUpgrade) { onUpgrade(); return; }
    openCheckout(plan);
  };

  // Native (store) build: no in-app purchase — just a friendly "come back tomorrow".
  if (isNative()) {
    return (
      <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.82)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }}>
        <div style={{ background: T.surface, border: `2px solid ${T.gold}`, borderRadius: 8, padding: "36px 28px", maxWidth: 420, width: "100%", textAlign: "center", fontFamily: T.font, boxShadow: `0 0 60px rgba(255,182,18,0.15)` }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
          <div style={{ color: T.gold, fontSize: 11, letterSpacing: 4, fontFamily: T.mono, textTransform: "uppercase", marginBottom: 12 }}>Daily Limit Reached</div>
          <h2 style={{ color: T.white, fontSize: 22, fontWeight: 700, marginBottom: 14, lineHeight: 1.3 }}>That's your free questions for today!</h2>
          <p style={{ color: T.dim, fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>
            Your free questions reset at midnight. Come back tomorrow to keep your streak going. 🔥
          </p>
          {hasPlayBilling() && (
            <button
              onClick={() => window.dispatchEvent(new Event("k53:open-paywall"))}
              style={{ width: "100%", minHeight: 48, padding: "15px 20px", background: T.gold, color: "#060D07", border: "none", borderRadius: 4, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: T.font, marginBottom: 10 }}
            >
              Unlock unlimited →
            </button>
          )}
          <button onClick={onClose} style={{ width: "100%", minHeight: 48, padding: "15px 20px", background: hasPlayBilling() ? "transparent" : T.gold, color: hasPlayBilling() ? T.dim : "#060D07", border: hasPlayBilling() ? `1px solid ${T.border}` : "none", borderRadius: 4, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: T.font }}>
            {hasPlayBilling() ? "Come back tomorrow" : "Got it →"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.82)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 9999,
      padding: "20px",
    }}>
      <div style={{
        background: T.surface,
        border: `2px solid ${T.gold}`,
        borderRadius: 8,
        padding: "36px 28px",
        maxWidth: 420,
        width: "100%",
        textAlign: "center",
        fontFamily: T.font,
        boxShadow: `0 0 60px rgba(255,182,18,0.15)`,
      }}>
        {/* Icon */}
        <div style={{ fontSize: 48, marginBottom: 16 }}>🎓</div>

        {/* Heading */}
        <div style={{
          color: T.gold,
          fontSize: 11,
          letterSpacing: 4,
          fontFamily: T.mono,
          textTransform: "uppercase",
          marginBottom: 12,
        }}>
          Daily Limit Reached
        </div>
        <h2 style={{
          color: T.white,
          fontSize: 22,
          fontWeight: 700,
          marginBottom: 14,
          lineHeight: 1.3,
          letterSpacing: -0.3,
        }}>
          You've used your 10 free questions today!
        </h2>
        <p style={{
          color: T.dim,
          fontSize: 14,
          lineHeight: 1.7,
          marginBottom: 24,
        }}>
          Unlock unlimited practice, mock exams, AI tutor explanations, and progress tracking.
          Less than the cost of one driving lesson.
        </p>

        {/* Pricing highlight */}
        <div style={{
          background: T.surfaceAlt,
          border: `1px solid ${T.borderBright}`,
          borderRadius: 6,
          padding: "16px 20px",
          marginBottom: 16,
          display: "flex",
          justifyContent: "center",
          gap: 24,
        }}>
          <button
            onClick={() => goCheckout("monthly")}
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "center" }}
          >
            <div style={{ color: T.gold, fontSize: 26, fontWeight: 700 }}>R29</div>
            <div style={{ color: T.dim, fontSize: 11, fontFamily: T.mono, letterSpacing: 2 }}>PER MONTH</div>
          </button>
          <div style={{ width: 1, background: T.border }} />
          <button
            onClick={() => goCheckout("bundle")}
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "center" }}
          >
            <div style={{ color: T.green, fontSize: 26, fontWeight: 700 }}>R69</div>
            <div style={{ color: T.dim, fontSize: 11, fontFamily: T.mono, letterSpacing: 2 }}>3 MONTHS</div>
          </button>
        </div>

        {/* CTA buttons */}
        <button
          onClick={() => goCheckout("monthly")}
          style={{
            width: "100%",
            padding: "15px 20px",
            background: T.gold,
            color: "#060D07",
            border: "none",
            borderRadius: 4,
            fontSize: 15,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: T.font,
            letterSpacing: 0.3,
            marginBottom: 8,
            transition: "opacity 0.15s",
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = "0.88"}
          onMouseLeave={e => e.currentTarget.style.opacity = "1"}
        >
          Unlock R29/month →
        </button>
        <button
          onClick={() => goCheckout("bundle")}
          style={{
            width: "100%",
            padding: "13px 20px",
            background: "transparent",
            color: T.green,
            border: `1px solid ${T.green}`,
            borderRadius: 4,
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: T.font,
            marginBottom: 8,
          }}
        >
          3 months for R69 — save R18 →
        </button>
        <button
          onClick={onClose}
          style={{
            width: "100%",
            padding: "11px 20px",
            background: "transparent",
            color: T.dim,
            border: `1px solid ${T.border}`,
            borderRadius: 4,
            fontSize: 13,
            cursor: "pointer",
            fontFamily: T.font,
            transition: "color 0.15s, border-color 0.15s",
          }}
          onMouseEnter={e => { e.currentTarget.style.color = T.text; e.currentTarget.style.borderColor = T.borderBright; }}
          onMouseLeave={e => { e.currentTarget.style.color = T.dim; e.currentTarget.style.borderColor = T.border; }}
        >
          Maybe Tomorrow
        </button>

        <p style={{ color: T.dim, fontSize: 11, marginTop: 14, fontFamily: T.mono, lineHeight: 1.6 }}>
          Secure payment via Paystack or PayFast · Limit resets at midnight
          <br />After paying, check your email for a sign-in link to activate your account.
        </p>
      </div>
    </div>
  );
}
