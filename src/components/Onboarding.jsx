import { useState } from "react";
import { T } from "../theme.js";
import { useLang } from "../LangContext.jsx";

export default function Onboarding({ onComplete }) {
  const { t, lang, setLang, LANGUAGES } = useLang();
  const [slide, setSlide] = useState(0);

  const SLIDES = [
    {
      emoji: "🇿🇦",
      title: t('ob1_title'),
      body: t('ob1_body'),
      cta: t('ob1_cta'),
    },
    {
      emoji: "🎯",
      title: t('ob2_title'),
      body: (
        <ol style={{ textAlign: "left", paddingLeft: 20, color: "#6B7A62", fontSize: 14, lineHeight: 2 }}>
          <li><strong style={{ color: "#E8EDE0" }}>Know Your Numbers</strong> — memorise the critical K53 values first</li>
          <li><strong style={{ color: "#E8EDE0" }}>Standard Gauntlet</strong> — drill all 9 rounds until you pass each</li>
          <li><strong style={{ color: "#E8EDE0" }}>Hybrid Gauntlet</strong> — master the tricky "EXCEPT" traps</li>
          <li><strong style={{ color: "#FFB612" }}>Mock Exam</strong> — 64 questions in the official format: 28 signs, 28 rules, 8 controls</li>
        </ol>
      ),
      cta: t('ob2_cta'),
    },
    {
      emoji: "🏆",
      title: t('ob3_title'),
      body: t('ob3_body'),
      cta: t('ob3_cta'),
    },
  ];

  const current = SLIDES[slide];
  const isLast = slide === SLIDES.length - 1;

  const advance = () => {
    if (isLast) {
      localStorage.setItem("k53_onboarding_complete", "true");
      onComplete();
    } else {
      setSlide(s => s + 1);
    }
  };

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.88)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 9999, padding: 20,
    }}>
      <div style={{
        background: T.surface,
        border: `2px solid ${T.gold}`,
        borderRadius: 10,
        padding: "40px 32px",
        maxWidth: 460, width: "100%",
        textAlign: "center",
        fontFamily: T.font,
        boxShadow: `0 0 80px rgba(255,182,18,0.18)`,
        position: "relative",
      }}>
        {/* Language first, so a learner who reads isiXhosa or Afrikaans can switch before anything else */}
        <div role="group" aria-label="Language" style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
          {LANGUAGES.map(l => (
            <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
              style={{ minHeight: 44, padding: "0 12px", borderRadius: 22, fontSize: 13, fontWeight: 700, cursor: "pointer",
                border: `1px solid ${lang === l.code ? T.gold : T.border}`,
                background: lang === l.code ? "rgba(255,182,18,0.14)" : "transparent", color: lang === l.code ? T.gold : T.dim }}>
              {l.nativeName}
            </button>
          ))}
        </div>

        {/* Slide dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 28 }}>
          {SLIDES.map((_, i) => (
            <div key={i} style={{
              width: i === slide ? 24 : 8, height: 8,
              borderRadius: 4,
              background: i === slide ? T.gold : T.border,
              transition: "all 0.3s",
            }} />
          ))}
        </div>

        <div style={{ fontSize: 52, marginBottom: 16 }}>{current.emoji}</div>

        <h2 style={{
          color: T.white, fontSize: 22, fontWeight: 700,
          marginBottom: 16, lineHeight: 1.3,
        }}>
          {current.title}
        </h2>

        <div style={{
          color: T.dim, fontSize: 14, lineHeight: 1.8,
          marginBottom: 32, minHeight: 100,
        }}>
          {current.body}
        </div>

        <button
          onClick={advance}
          style={{
            width: "100%", padding: "15px 20px",
            background: T.gold, color: "#060D07",
            border: "none", borderRadius: 5,
            fontSize: 15, fontWeight: 700,
            cursor: "pointer", fontFamily: T.font,
          }}
        >
          {current.cta}
        </button>

        {!isLast && (
          <button
            onClick={() => {
              localStorage.setItem("k53_onboarding_complete", "true");
              onComplete();
            }}
            style={{
              marginTop: 12, background: "transparent",
              border: "none", color: T.dim, fontSize: 12,
              cursor: "pointer", fontFamily: T.font,
            }}
          >
            {t('btn_skipIntro')}
          </button>
        )}
      </div>
    </div>
  );
}
