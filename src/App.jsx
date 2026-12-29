import { useState, useEffect, useCallback, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { T as BaseT, getFontSize, setFontSize } from './theme.js';
import { useLang } from './LangContext.jsx';

// ── Games ──────────────────────────────────────────────────────────────────────
// Lazy-loaded so each game ships as its own on-demand chunk (kept out of the
// initial bundle). The <Suspense> boundary lives inside GameErrorBoundary.
const Gauntlet            = lazy(() => import('./games/Gauntlet.jsx'));
const HybridGauntlet      = lazy(() => import('./games/HybridGauntlet.jsx'));
const PatternTrainer      = lazy(() => import('./games/PatternTrainer.jsx'));
const RoadRulesGauntlet   = lazy(() => import('./games/RoadRulesGauntlet.jsx'));
const VehicleControls     = lazy(() => import('./games/VehicleControls.jsx'));
const PDPPrep             = lazy(() => import('./games/PDPPrep.jsx'));
const MotorcycleGauntlet   = lazy(() => import('./games/MotorcycleGauntlet.jsx'));
const HeavyVehicleGauntlet = lazy(() => import('./games/HeavyVehicleGauntlet.jsx'));
const RoadSignsQuiz        = lazy(() => import('./games/RoadSignsQuiz.jsx'));
const SignShapeTrainer     = lazy(() => import('./games/SignShapeTrainer.jsx'));
const RoadMarkingsDrill    = lazy(() => import('./games/RoadMarkingsDrill.jsx'));
const ScenarioDrill       = lazy(() => import('./games/ScenarioDrill.jsx'));
const K53LearnerExam      = lazy(() => import('./games/K53LearnerExam.jsx'));
const VoiceMode           = lazy(() => import('./games/VoiceMode.jsx'));
import Landing             from './components/Landing.jsx';
import TestDayPrep          from './components/TestDayPrep.jsx';
import MentalHealthSupport  from './components/MentalHealthSupport.jsx';

// ── Phase C: Community ────────────────────────────────────────────────────────
const PassWall          = lazy(() => import('./games/PassWall.jsx'));
const StudyGroupBattle  = lazy(() => import('./games/StudyGroupBattle.jsx'));
const DLTCTips          = lazy(() => import('./games/DLTCTips.jsx'));
const WeeklyChallenge   = lazy(() => import('./games/WeeklyChallenge.jsx'));
const SchoolDashboard   = lazy(() => import('./games/SchoolDashboard.jsx'));
const CommunityQA       = lazy(() => import('./games/CommunityQA.jsx'));

// ── Phase D: Adaptive Drills ──────────────────────────────────────────────────
const SequenceBuilder   = lazy(() => import('./games/SequenceBuilder.jsx'));
const ConfusablesBattle = lazy(() => import('./games/ConfusablesBattle.jsx'));
const SpeedRecognition  = lazy(() => import('./games/SpeedRecognition.jsx'));
const ContextCluster    = lazy(() => import('./games/ContextCluster.jsx'));
const WeakSpotTargeter  = lazy(() => import('./games/WeakSpotTargeter.jsx'));
const DailyDiagnostic   = lazy(() => import('./games/DailyDiagnostic.jsx'));

// ── Components ─────────────────────────────────────────────────────────────────
import GameErrorBoundary from './components/GameErrorBoundary.jsx';
import Onboarding        from './components/Onboarding.jsx';
import Confetti          from './components/Confetti.jsx';
import { BadgeToast, BadgeGrid, LevelUpToast, XpFlash, checkAndAwardBadges, hasBadge } from './components/Badges.jsx';
import AuthModal         from './components/AuthModal.jsx';
import ProgressHistory   from './components/ProgressHistory.jsx';
import WeakSpotsReview   from './components/WeakSpotsReview.jsx';
import VehicleChecklist  from './components/VehicleChecklist.jsx';
import Settings          from './components/Settings.jsx';
import Footer            from './components/Footer.jsx';
import NervesPanel       from './components/NervesPanel.jsx';

// ── Utils ──────────────────────────────────────────────────────────────────────
import { recordStudyDay, getStreak } from './utils/streakTracker.js';
import { getWeakNerves, getTotals } from './utils/masteryStore.js';
import { sfx } from './utils/sounds.js';
import { supabase } from './supabase.js';
import { apiBase, openCheckout, isNative, isAppGallery } from './utils/runtime.js';
import { hasPlayBilling, syncPlayPurchases } from './utils/playBilling.js';
import StorePaywall from './components/StorePaywall.jsx';
import {
  getTier, getRemainingToday, hasPDPAccess, TIER_LABELS, activateTier, TIERS,
  storePremiumToken, isInFreeTrial, daysLeftInTrial,
} from './freemium.js';

// ── Constants ──────────────────────────────────────────────────────────────────
const ONBOARDING_KEY = 'k53_onboarding_complete';
const CODE_PREF_KEY  = 'k53_code_pref';
const LANDING_KEY    = 'k53_landing_seen';
const LAST_GAME_KEY  = 'k53_last_played';

const GAME_NERVE_MAP = {
  gauntlet:'controls', hybrid:'rules', patterns:'rules', road_rules:'rules',
  mockexam:'practical', controls:'controls', pdp:'practical', motorcycle:'controls',
  heavy:'controls', moto_exam:'practical', roadsigns:'signs', sign_shape:'signs',
  road_marks:'markings', scenario:'scenarios', learner_exam:'practical',
  voice:'signs',
  pass_wall:'community', study_battle:'community', weekly_chall:'community',
  dltc_tips:'community', school_dash:'community', community_qa:'community',
  // Phase D
  seq_builder:'practical', confusables:'signs', speed_recog:'rules',
  ctx_cluster:'scenarios', weak_target:'rules', daily_diag:'practical',
};
const NERVE_COLOR_MAP = {
  signs:'#DE3831', rules:'#FFB612', controls:'#007A4D',
  scenarios:'#4472CA', markings:'#6c47ff', practical:'#FF6B35',
  community:'#9B59B6',
};
const NERVE_GAME_MAP = {
  signs:'roadsigns', rules:'road_rules', controls:'gauntlet',
  scenarios:'scenario', markings:'road_marks', practical:'learner_exam',
};
const CATS = [
  { id:'all',       label:'All',       icon:'🗂️' },
  { id:'signs',     label:'Signs',     icon:'🚦' },
  { id:'rules',     label:'Rules',     icon:'📋' },
  { id:'controls',  label:'Controls',  icon:'🔩' },
  { id:'exam',      label:'Exam',      icon:'📄' },
  { id:'practice',  label:'Practice',  icon:'🧠' },
  { id:'scenarios', label:'Scenarios', icon:'🎯' },
  { id:'community', label:'Community', icon:'🤝' },
];

// SVG grainy noise — inline, zero dependencies
const GRAIN_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E")`;

function buildLiveTheme() {
  const size = getFontSize();
  const scales = {
    small:  { base: 13, lg: 15, xl: 17, xxl: 22, heading: 26 },
    medium: { base: 15, lg: 17, xl: 19, xxl: 24, heading: 28 },
    large:  { base: 17, lg: 19, xl: 21, xxl: 27, heading: 32 },
    xlarge: { base: 20, lg: 22, xl: 24, xxl: 30, heading: 36 },
  };
  const s = scales[size] || scales.medium;
  return { ...BaseT, fontSize: s.base, fontSizeLg: s.lg, fontSizeXl: s.xl, fontSizeXxl: s.xxl, fontSizeHeading: s.heading };
}

// ── Licence codes ──────────────────────────────────────────────────────────────
const CODES_BASE = [
  { id: 'code12', label: 'Code 1/2', subKey: 'code_motorcycle', icon: '🏍️' },
  { id: 'code8',  label: 'Code 8',   subKey: 'code_light',      icon: '🚗' },
  { id: 'code10', label: 'Code 10',  subKey: 'code_heavy',      icon: '🚛' },
  { id: 'code14', label: 'Code 14',  subKey: 'code_extraheavy', icon: '🚚' },
];

// ── Games catalogue with code relevance ────────────────────────────────────────
const GAMES_BASE = [
  { id: 'motorcycle',   icon: '🏍️', tier: 'free',    diff: 'beginner',     cat: 'controls',  codes: ['code12'] },
  { id: 'moto_exam',    icon: '📝', tier: 'free',    diff: 'intermediate', cat: 'exam',      codes: ['code12'] },
  { id: 'gauntlet',     icon: '⚡', tier: 'free',    diff: 'beginner',     cat: 'controls',  codes: ['code8'] },
  { id: 'mockexam',     icon: '📝', tier: 'free',    diff: 'intermediate', cat: 'exam',      codes: ['code8'], hidden: true }, // same engine as learner_exam; kept for deep links
  { id: 'hybrid',       icon: '🔥', tier: 'premium', diff: 'advanced',     cat: 'rules',     codes: ['code8'] },
  { id: 'heavy',        icon: '🚛', tier: 'free',    diff: 'beginner',     cat: 'controls',  codes: ['code10', 'code14'] },
  { id: 'pdp',          icon: '🎓', tier: 'pdp',     diff: 'professional', cat: 'exam',      codes: ['code10', 'code14'] },
  { id: 'road_rules',   icon: '🚦', tier: 'free',    diff: 'beginner',     cat: 'rules',     codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'controls',     icon: '🔩', tier: 'free',    diff: 'beginner',     cat: 'controls',  codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'patterns',     icon: '🔢', tier: 'free',    diff: 'intermediate', cat: 'rules',     codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'roadsigns',    icon: '🛑', tier: 'free',    diff: 'beginner',     cat: 'signs',     codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'sign_shape',   icon: '🔷', tier: 'free',    diff: 'beginner',     cat: 'signs',     codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'road_marks',   icon: '🟡', tier: 'free',    diff: 'intermediate', cat: 'signs',     codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'scenario',     icon: '🎯', tier: 'free',    diff: 'intermediate', cat: 'scenarios', codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'learner_exam', icon: '📄', tier: 'free',    diff: 'intermediate', cat: 'exam',      codes: ['code8'] },
  { id: 'voice',        icon: '🎙️', tier: 'premium', diff: 'advanced',     cat: 'signs',     codes: ['code12', 'code8', 'code10', 'code14'] },
  // Phase C: Community
  { id: 'pass_wall',    icon: '🏆', tier: 'free',    diff: 'beginner',     cat: 'community', codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'study_battle', icon: '⚔️', tier: 'free',    diff: 'intermediate', cat: 'community', codes: ['code12', 'code8', 'code10', 'code14'] },

  { id: 'weekly_chall', icon: '🏅', tier: 'free',    diff: 'intermediate', cat: 'community', codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'dltc_tips',    icon: '📌', tier: 'free',    diff: 'beginner',     cat: 'community', codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'school_dash',  icon: '🏫', tier: 'free',    diff: 'beginner',     cat: 'community', codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'community_qa', icon: '❓', tier: 'free',    diff: 'beginner',     cat: 'community', codes: ['code12', 'code8', 'code10', 'code14'] },
  // Phase D: Adaptive Drills
  { id: 'daily_diag',   icon: '📊', tier: 'free',    diff: 'beginner',     cat: 'practice',  codes: ['code12', 'code8', 'code10', 'code14'], hidden: true }, // launched from the home hero; not shown as a duplicate card
  { id: 'weak_target',  icon: '🎯', tier: 'free',    diff: 'intermediate', cat: 'practice',  codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'ctx_cluster',  icon: '🧩', tier: 'free',    diff: 'intermediate', cat: 'scenarios', codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'seq_builder',  icon: '📋', tier: 'free',    diff: 'intermediate', cat: 'controls',  codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'confusables',  icon: '🥊', tier: 'free',    diff: 'intermediate', cat: 'signs',     codes: ['code12', 'code8', 'code10', 'code14'] },
  { id: 'speed_recog',  icon: '⚡', tier: 'free',    diff: 'intermediate', cat: 'rules',     codes: ['code12', 'code8', 'code10', 'code14'], hidden: true }, // number-drill folded into Pattern Trainer (same content, fuller format)
];

const DIFF_COLORS = {
  beginner:     '#007A4D',
  intermediate: '#FFB612',
  advanced:     '#DE3831',
  professional: '#6c47ff',
};

const NAV_ICONS = {
  home: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  exam: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  weak: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  ),
  you: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
};

const NAV_BASE = [
  { id: 'home', labelKey: 'nav_home' },
  { id: 'exam', labelKey: 'nav_exam' },
  { id: 'weak', labelKey: 'nav_weak' },
  { id: 'you',  labelKey: 'nav_you'  },
];

const PLANS = [
  { tier: TIERS.MONTHLY, label: 'Monthly',        price: 'R29', period: '/mo',  desc: 'Unlimited questions',          highlight: false },
  { tier: TIERS.BUNDLE,  label: '3-Month Bundle', price: 'R69', period: '',     desc: 'Save R18 vs monthly',          highlight: true  },
  { tier: TIERS.LIFETIME,label: 'Lifetime',       price: 'R149',period: '',     desc: 'One-time · all modes forever', highlight: false },
];

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }),
};

const sheetVariants = {
  hidden:  { y: '100%' },
  visible: { y: 0, transition: { type: 'spring', damping: 28, stiffness: 280 } },
  exit:    { y: '100%', transition: { duration: 0.22 } },
};

function shareWhatsApp(streak) {
  const text = ['🇿🇦 K53 Drill Master', `🔥 ${streak}-day study streak!`, '📚 Practising for my SA learner\'s licence', '💪 k53drillmaster.co.za'].join('\n');
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}

// ── Sheet modal wrapper ────────────────────────────────────────────────────────
function Sheet({ show, onClose, children }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 9990, display: 'flex', alignItems: 'flex-end' }}
          onClick={onClose}
          onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            variants={sheetVariants} initial="hidden" animate="visible" exit="exit"
            style={{ width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const { t, lang, setLang, LANGUAGES } = useLang();
  const CODES = CODES_BASE.map(c => ({ ...c, sub: t(c.subKey) }));
  const GAMES = GAMES_BASE.map(g => ({ ...g, label: t(`game_${g.id}`), desc: t(`game_${g.id}_desc`) }));
  const NAV   = NAV_BASE.map(n => ({ ...n, label: t(n.labelKey) }));
  const _deepRaw = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('game') : null;
  // A shared link may open any game, but paid games only for users who have access.
  const _deepGame = (() => {
    const g = _deepRaw && GAMES_BASE.find(x => x.id === _deepRaw);
    if (!g) return null;
    if (g.tier === 'pdp' && !hasPDPAccess()) return null;
    if (g.tier === 'premium' && getTier() === TIERS.FREE) return null;
    return g.id;
  })();
  const [T, setT]             = useState(buildLiveTheme);
  const [showLanding, setShowLanding]       = useState(() => !_deepGame && !localStorage.getItem(LANDING_KEY) && !localStorage.getItem(ONBOARDING_KEY));
  const [showOnboarding, setShowOnboarding] = useState(() => !_deepGame && !localStorage.getItem(ONBOARDING_KEY));
  const [activeCat, setActiveCat]           = useState('all');
  const [activeGame, setActiveGame]         = useState(_deepGame || null);
  const [navTab, setNavTab]                 = useState('home');
  const [streak, setStreak]                 = useState(() => getStreak());
  const [tier, setTier]                     = useState(() => getTier());
  const [remaining, setRemaining]           = useState(() => getRemainingToday());
  const [selectedCode, setSelectedCode]     = useState(() => localStorage.getItem(CODE_PREF_KEY) || 'code8');
  const [pendingBadge, setPendingBadge]     = useState(null);
  const [nativeLocked, setNativeLocked]     = useState(null);
  const [pendingLevelUp, setPendingLevelUp] = useState(null);
  const [confettiActive, setConfettiActive] = useState(false);
  const [showPaywall, setShowPaywall]       = useState(false);
  const [showBadgeGrid, setShowBadgeGrid]   = useState(false);
  const [showAuth, setShowAuth]             = useState(false);
  const [user, setUser]                     = useState(null);
  const [subMsg, setSubMsg]                 = useState('');
  const [refreshKey, setRefreshKey]         = useState(0);
  const [showAllModes, setShowAllModes]     = useState(false);

  // ── Persist code preference ─────────────────────────────────────────────────
  const handleCodeSelect = (codeId) => {
    setSelectedCode(codeId);
    localStorage.setItem(CODE_PREF_KEY, codeId);
  };

  // ── Supabase auth ───────────────────────────────────────────────────────────
  useEffect(() => {
    // Auto-trigger Google OAuth when redirected from landing page with ?auth=google
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth') === 'google' && supabase) {
      window.history.replaceState({}, '', window.location.pathname);
      supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      return;
    }
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) { setUser(session.user); checkSubscription(session.user); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user || null;
      setUser(u);
      if (u) { checkSubscription(u); setShowAuth(false); }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function checkSubscription(u) {
    if (!supabase) return;
    if (hasPlayBilling()) {
      // A Play purchase the server has not confirmed yet (app closed mid-purchase, no
      // signal): send it now, then read the plan. Never blocks sign-in.
      try { await syncPlayPurchases(); } catch {}
    }
    try {
      const { data } = await supabase.from('subscribers').select('plan,expires_at').eq('user_id', u.id).single();
      if (data) {
        storePremiumToken(data.plan, data.expires_at);
        refreshTier();
        setSubMsg('');
      } else {
        setSubMsg('No active subscription found. Email hello@creativelynanda.co.za');
      }
    } catch {}
  }

  const refreshTier = useCallback(() => {
    setTier(getTier());
    setRemaining(getRemainingToday());
  }, []);

  // Daily-limit gates inside the drills ask for the Play paywall this way.
  useEffect(() => {
    // Drills and Settings render on their own (early return), so go home first or the sheet never shows.
    const open = () => { setActiveGame(null); setNavTab('home'); setNativeLocked(''); };
    window.addEventListener('k53:open-paywall', open);
    return () => window.removeEventListener('k53:open-paywall', open);
  }, []);

  // Settings -> Restore purchases: re-read the plan from the server.
  useEffect(() => {
    const recheck = () => { if (user) checkSubscription(user); };
    window.addEventListener('k53:recheck-plan', recheck);
    return () => window.removeEventListener('k53:recheck-plan', recheck);
  }, [user]);

  useEffect(() => {
    window.addEventListener('focus', refreshTier);
    return () => window.removeEventListener('focus', refreshTier);
  }, [refreshTier]);

  // Handle unlock token from PayFast redirect. The token only unlocks once the ITN
  // (server-to-server) has CONFIRMED payment, so verify may return `pending` briefly —
  // retry for ~30s to cover the redirect-vs-ITN race. No payment → never unlocks.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const unlock = params.get('unlock');
    if (!unlock) return;
    let attempts = 0;
    let cancelled = false;
    const tryVerify = () => {
      if (cancelled) return;
      fetch(`${apiBase()}/api/verify?token=${unlock}`).then(r => r.json()).then(d => {
        if (cancelled) return;
        if (d.ok) { storePremiumToken(d.plan, d.expires_at); refreshTier(); setShowAuth(true); }
        else if (d.pending && attempts < 12) { attempts++; setTimeout(tryVerify, 2500); }
      }).catch(() => {});
    };
    tryVerify();
    window.history.replaceState({}, '', '/');
    return () => { cancelled = true; };
  }, [refreshTier]);

  // Deep-link: a topic landing page opens the app at /?game=<id>; state is
  // seeded from it above — clean the param out of the URL and mark seen.
  useEffect(() => {
    if (!_deepGame) return;
    localStorage.setItem(LANDING_KEY, '1');
    localStorage.setItem(ONBOARDING_KEY, '1');
    window.history.replaceState({}, '', '/');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Browser back button → return to home instead of exiting the app
  useEffect(() => {
    const onPop = () => { setActiveGame(null); setNavTab('home'); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Push a history entry whenever we enter a game or non-home tab so browser back works
  useEffect(() => {
    if (activeGame !== null || navTab !== 'home') {
      window.history.pushState({ k53: true }, '');
    }
  }, [activeGame, navTab]);

  const onOnboardingComplete = useCallback(() => {
    localStorage.setItem(ONBOARDING_KEY, '1');
    setShowOnboarding(false);
  }, []);

  // Celebrate a level-up from anywhere (recordAnswer broadcasts it).
  useEffect(() => {
    const onLevelUp = (e) => { setPendingLevelUp(e.detail?.level || null); setConfettiActive(true); try { sfx('pass'); } catch {} };
    window.addEventListener('k53:levelup', onLevelUp);
    return () => window.removeEventListener('k53:levelup', onLevelUp);
  }, []);

  const onGameBack = useCallback(() => {
    setActiveGame(null);
    const newStreak = getStreak();
    setStreak(newStreak);
    refreshTier();
    setRefreshKey(k => k + 1); // re-reads mastery store → NervesPanel updates
    const totals = getTotals();
    const awarded = checkAndAwardBadges({ streakCount: newStreak, totalAnswered: totals.totalAnswered, overallAccuracy: totals.overallAccuracy });
    if (awarded?.length) { setPendingBadge(awarded[0]); setConfettiActive(true); }
  }, [refreshTier]);

  // Games call onPass({ perfect, mock, allRounds, speedAce, pdp }) on a win.
  const onGamePass = useCallback((result = {}) => {
    setConfettiActive(true);
    const totals = getTotals();
    const awarded = checkAndAwardBadges({
      streakCount: getStreak(),
      totalAnswered: totals.totalAnswered,
      overallAccuracy: totals.overallAccuracy,
      justPerfectRound: result.perfect,
      justPassedMock: result.mock,
      allRoundsComplete: result.allRounds,
      speedAce: result.speedAce,
    });
    if (awarded?.length) setPendingBadge(awarded[0]);
  }, []);

  const handleGameSelect = useCallback((game) => {
    // Store apps never open the web checkout: the Play build opens Google Play Billing,
    // the AppGallery build only explains that the drill is locked.
    if (game.tier === 'pdp' && !hasPDPAccess()) { if (isNative()) setNativeLocked(game.label || 'This drill'); else setShowPaywall(true); return; }
    if (game.tier === 'premium' && tier === TIERS.FREE) { if (isNative()) setNativeLocked(game.label || 'This drill'); else setShowPaywall(true); return; }
    recordStudyDay();
    localStorage.setItem(LAST_GAME_KEY, game.id);
    setActiveGame(game.id);
  }, [tier]);

  const handleNavTap = useCallback((id) => {
    setNavTab(id);
  }, []);

  const handleFontSizeChange = useCallback((size) => {
    setFontSize(size);
    setT(buildLiveTheme());
  }, []);

  // ── Confetti overlay — always render on top of games ────────────────────────
  const confettiOverlay = (
    <>
      <Confetti active={confettiActive} />
      <XpFlash />
      {pendingBadge && <BadgeToast badgeId={pendingBadge} onDismiss={() => { setPendingBadge(null); setConfettiActive(false); }} />}
      {pendingLevelUp && <LevelUpToast level={pendingLevelUp} onDismiss={() => { setPendingLevelUp(null); setConfettiActive(false); }} />}
    </>
  );

  // ── Landing (new users) ─────────────────────────────────────────────────────
  if (showLanding) return <Landing onStart={() => { localStorage.setItem(LANDING_KEY, '1'); setShowLanding(false); }} />;

  // ── Game routes ─────────────────────────────────────────────────────────────
  if (showOnboarding) return <Onboarding onComplete={onOnboardingComplete} />;
  if (activeGame === 'gauntlet')    return <><GameErrorBoundary onBack={onGameBack} gameName="Code 8 Gauntlet"><Gauntlet            onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'hybrid')      return <><GameErrorBoundary onBack={onGameBack} gameName="Hybrid Gauntlet"><HybridGauntlet      onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'patterns')    return <><GameErrorBoundary onBack={onGameBack} gameName="Pattern Trainer"><PatternTrainer      onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'road_rules')  return <><GameErrorBoundary onBack={onGameBack} gameName="Road Rules Gauntlet"><RoadRulesGauntlet   onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'mockexam')    return <><GameErrorBoundary onBack={onGameBack} gameName="Mock Exam"><K53LearnerExam variant="lmv" onBack={onGameBack} onPass={onGamePass} onGoToGame={(gId) => handleGameSelect(GAMES.find(g => g.id === gId) || { id: gId, tier: 'free' })} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'controls')    return <><GameErrorBoundary onBack={onGameBack} gameName="Vehicle Controls"><VehicleControls     onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'pdp')         return <><GameErrorBoundary onBack={onGameBack} gameName="PDP Prep"><PDPPrep             onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'motorcycle')  return <><GameErrorBoundary onBack={onGameBack} gameName="Motorcycle Gauntlet"><MotorcycleGauntlet  onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'heavy')       return <><GameErrorBoundary onBack={onGameBack} gameName="Heavy Vehicle Gauntlet"><HeavyVehicleGauntlet onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'moto_exam')   return <><GameErrorBoundary onBack={onGameBack} gameName="Motorcycle Mock Exam"><K53LearnerExam variant="mc" onBack={onGameBack} onPass={onGamePass} onGoToGame={(gId) => handleGameSelect(GAMES.find(g => g.id === gId) || { id: gId, tier: 'free' })} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'roadsigns')   return <><GameErrorBoundary onBack={onGameBack} gameName="Road Signs Quiz"><RoadSignsQuiz         onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'sign_shape')  return <><GameErrorBoundary onBack={onGameBack} gameName="Sign Shape Trainer"><SignShapeTrainer       onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'road_marks')  return <><GameErrorBoundary onBack={onGameBack} gameName="Road Markings Drill"><RoadMarkingsDrill      onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'scenario')    return <><GameErrorBoundary onBack={onGameBack} gameName="Scenario Drill"><ScenarioDrill          onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'learner_exam') return <><GameErrorBoundary onBack={onGameBack} gameName="K53 Learner's Exam"><K53LearnerExam         onBack={onGameBack} onPass={onGamePass} onGoToGame={(gId) => handleGameSelect(GAMES.find(g => g.id === gId) || { id: gId, tier: 'free' })} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'voice')        return <><GameErrorBoundary onBack={onGameBack} gameName="Voice Mode"><VoiceMode              onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;

  // ── Phase C: Community routes ──────────────────────────────────────────────
  if (activeGame === 'pass_wall')    return <GameErrorBoundary onBack={onGameBack} gameName="Pass Wall"><PassWall         onBack={onGameBack} /></GameErrorBoundary>;
  if (activeGame === 'study_battle') return <><GameErrorBoundary onBack={onGameBack} gameName="Study Battle"><StudyGroupBattle onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'dltc_tips')    return <GameErrorBoundary onBack={onGameBack} gameName="DLTC Tips"><DLTCTips          onBack={onGameBack} /></GameErrorBoundary>;
  if (activeGame === 'weekly_chall') return <><GameErrorBoundary onBack={onGameBack} gameName="Weekly Challenge"><WeeklyChallenge  onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'school_dash')  return <GameErrorBoundary onBack={onGameBack} gameName="School Dashboard"><SchoolDashboard  onBack={onGameBack} /></GameErrorBoundary>;
  if (activeGame === 'community_qa') return <GameErrorBoundary onBack={onGameBack} gameName="Community Q&A"><CommunityQA      onBack={onGameBack} /></GameErrorBoundary>;

  // ── Phase D: Adaptive Drills ─────────────────────────────────────────────────
  if (activeGame === 'daily_diag')   return <><GameErrorBoundary onBack={onGameBack} gameName="Daily Diagnostic"><DailyDiagnostic  onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'weak_target')  return <><GameErrorBoundary onBack={onGameBack} gameName="Weak Spot Targeter"><WeakSpotTargeter onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'ctx_cluster')  return <><GameErrorBoundary onBack={onGameBack} gameName="Context Cluster"><ContextCluster   onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'seq_builder')  return <><GameErrorBoundary onBack={onGameBack} gameName="Sequence Builder"><SequenceBuilder  onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'confusables')  return <><GameErrorBoundary onBack={onGameBack} gameName="Confusables Battle"><ConfusablesBattle onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;
  if (activeGame === 'speed_recog')  return <><GameErrorBoundary onBack={onGameBack} gameName="Speed Recognition"><SpeedRecognition onBack={onGameBack} onPass={onGamePass} /></GameErrorBoundary>{confettiOverlay}</>;

  // ── Tab routes ──────────────────────────────────────────────────────────────
  if (navTab === 'exam') return <ExamIntro onBack={() => setNavTab('home')} onStart={() => { setNavTab('home'); handleGameSelect(GAMES.find(g => g.id === 'learner_exam') || { id: 'learner_exam', tier: 'free' }); }} />;
  if (navTab === 'checklist') return <VehicleChecklist onBack={() => setNavTab('home')} />;
  if (navTab === 'testday')   return <TestDayPrep      onBack={() => setNavTab('home')} />;
  if (navTab === 'weak')      return <WeakSpotsReview  onBack={() => setNavTab('home')} />;
  if (navTab === 'progress')  return <ProgressHistory  onBack={() => setNavTab('home')} />;
  if (navTab === 'settings' || navTab === 'you') return <Settings onBack={() => setNavTab('home')} onFontSizeChange={handleFontSizeChange} />;

  // ── Dashboard ───────────────────────────────────────────────────────────────
  const inTrial   = isInFreeTrial();
  const trialLeft = daysLeftInTrial();
  const weakNerves = getWeakNerves(1);
  const weakNerve  = weakNerves[0] || null;
  const lastGame   = localStorage.getItem(LAST_GAME_KEY);
  const lastGameObj = GAMES.find(g => g.id === lastGame);
  const filteredGames = GAMES
    .filter(g => !g.hidden)
    .filter(g => g.codes.includes(selectedCode))
    .filter(g => activeCat === 'all' || g.cat === activeCat);
  // Progressive disclosure: on the default (all) view show a curated few; a
  // chosen category or "Show all" reveals the full catalogue.
  const RECOMMENDED_IDS = ['learner_exam', 'roadsigns', 'road_rules', 'scenario', 'controls', 'mockexam'];
  const showingAll = showAllModes || activeCat !== 'all';
  const recommended = RECOMMENDED_IDS.map(id => filteredGames.find(g => g.id === id)).filter(Boolean).slice(0, 4);
  const shownGames = showingAll ? filteredGames : (recommended.length ? recommended : filteredGames.slice(0, 4));

  return (
    <div style={{ minHeight: '100vh', background: T.bg, color: T.text, fontFamily: T.font, fontSize: T.fontSize, paddingBottom: 84 }}>
      <Confetti active={confettiActive} />
      {pendingBadge && <BadgeToast badgeId={pendingBadge} onDismiss={() => { setPendingBadge(null); setConfettiActive(false); }} />}
      {pendingLevelUp && <LevelUpToast level={pendingLevelUp} onDismiss={() => { setPendingLevelUp(null); setConfettiActive(false); }} />}

      {/* ── Slim top bar ─────────────────────────────────────────────────────── */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: T.surface, borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: 'flex', height: 3 }}>
          {['#007A4D','#FFB612','#DE3831','#4472CA','#000','#F5F5F0'].map((c,i) => (
            <div key={i} style={{ flex: 1, background: c }} />
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 14px', height: 50, gap: 8 }}>
          <span style={{ fontWeight: 800, fontSize: T.fontSizeLg, color: T.text, letterSpacing: -0.3, flex: 1 }}>
            K53 <span style={{ fontSize: 16 }}>🇿🇦</span>
          </span>
          <div style={{ background: 'rgba(255,182,18,0.1)', border: '1px solid rgba(255,182,18,0.2)', borderRadius: 99, padding: '3px 9px', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 13 }}>🔥</span>
            <span style={{ color: T.gold, fontWeight: 700, fontSize: 11 }}>{streak}</span>
          </div>
          {(inTrial || tier !== TIERS.FREE) && (
            <div style={{ background: 'rgba(0,122,77,0.15)', border: '1px solid rgba(0,122,77,0.3)', borderRadius: 99, padding: '3px 9px' }}>
              <span style={{ color: '#4ade80', fontWeight: 700, fontSize: 10 }}>{inTrial ? `🎁 ${trialLeft}d` : '✅ PRO'}</span>
            </div>
          )}
          <motion.button whileTap={{ scale: 0.88 }} onClick={() => setShowBadgeGrid(true)}
            style={{ background: 'none', border: 'none', color: T.gold, cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 2 }}>
            🏅
          </motion.button>
          {!user ? (
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => setShowAuth(true)}
              style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${T.border}`, borderRadius: 8, padding: '4px 10px', color: T.dim, cursor: 'pointer', fontSize: 11, fontFamily: T.font }}>
              Sign in
            </motion.button>
          ) : (
            <motion.button whileTap={{ scale: 0.9 }} onClick={() => { supabase?.auth.signOut(); setUser(null); setSubMsg(''); }}
              style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${T.border}`, borderRadius: 8, padding: '4px 10px', color: T.dim, cursor: 'pointer', fontSize: 11, fontFamily: T.font }}>
              Out
            </motion.button>
          )}
        </div>
      </header>

      <main id="main-content" tabIndex={-1} style={{ padding: '16px 16px 0', outline: 'none' }}>

        {/* ── Language: visible on home so non-English speakers find it (feedback Nov 4) */}
        <div role="group" aria-label="Language" style={{ display: 'flex', gap: 8, marginBottom: 12, justifyContent: 'flex-end' }}>
          {LANGUAGES.map(l => (
            <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
              style={{ minHeight: 44, padding: '0 14px', borderRadius: 22, fontSize: 13, fontWeight: 700, cursor: 'pointer',
                border: `1px solid ${lang === l.code ? T.gold : 'rgba(255,255,255,0.15)'}`,
                background: lang === l.code ? 'rgba(255,184,28,0.14)' : 'transparent', color: lang === l.code ? T.gold : T.dim }}>
              {l.nativeName}
            </button>
          ))}
        </div>

        {/* ── Hero: one primary action ─────────────────────────────────────────── */}
        <motion.div whileTap={{ scale: 0.98 }}
          onClick={() => handleGameSelect(GAMES.find(g => g.id === 'daily_diag') || { id: 'daily_diag', tier: 'free' })}
          style={{ background: 'linear-gradient(135deg,#007A4D,#005a38)', borderRadius: 18, padding: '18px 18px 16px', cursor: 'pointer', position: 'relative', overflow: 'hidden', marginBottom: 16, boxShadow: '0 6px 24px rgba(0,122,77,0.25)' }}>
          <div style={{ position: 'absolute', bottom: -18, right: -6, fontSize: 84, opacity: 0.14, lineHeight: 1 }}>📊</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.78)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 }}>
            {streak > 0 ? `🔥 ${streak}` : t('hero_title')}
          </div>
          <div style={{ fontWeight: 800, fontSize: 23, color: '#fff', lineHeight: 1.12, marginBottom: 7 }}>{t('hero_today')}</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.82)', lineHeight: 1.4, marginBottom: 14, maxWidth: '78%' }}>{t('hero_sub')}</div>
          <div style={{ background: T.gold, borderRadius: 9, padding: '10px 18px', display: 'inline-block' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#000', letterSpacing: 0.3 }}>{t('hero_cta')} →</span>
          </div>
        </motion.div>

        {/* ── Personalised quick-start (secondary) ─────────────────────────────── */}
        {(weakNerve || lastGameObj) && (
          <div style={{ overflowX: 'auto', display: 'flex', gap: 10, paddingBottom: 4, marginBottom: 18, scrollbarWidth: 'none' }}>
            {weakNerve && (
              <motion.div whileTap={{ scale: 0.96 }}
                onClick={() => handleGameSelect(GAMES.find(g => g.id === NERVE_GAME_MAP[weakNerve.id]) || { id: NERVE_GAME_MAP[weakNerve.id], tier: 'free' })}
                style={{ flexShrink: 0, width: 150, background: `linear-gradient(135deg,${weakNerve.color}cc,${weakNerve.color}88)`, borderRadius: 14, padding: '14px 14px 12px', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', bottom: -10, right: -8, fontSize: 44, opacity: 0.18, lineHeight: 1 }}>⚡</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.85)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 3 }}>{t('nav_weak')}</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#fff', lineHeight: 1.2, marginBottom: 4 }}>{weakNerve.label}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>{weakNerve.score}% mastery</div>
                <div style={{ marginTop: 8, background: 'rgba(255,255,255,0.2)', borderRadius: 6, padding: '4px 9px', display: 'inline-block' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#fff', letterSpacing: 0.5 }}>DRILL IT →</span>
                </div>
              </motion.div>
            )}

            {lastGameObj && (
              <motion.div whileTap={{ scale: 0.96 }}
                onClick={() => handleGameSelect(lastGameObj)}
                style={{ flexShrink: 0, width: 150, background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 14, padding: '14px 14px 12px', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', bottom: -10, right: -8, fontSize: 44, opacity: 0.1, lineHeight: 1 }}>{lastGameObj.icon}</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: T.dim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 3 }}>Last played</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: T.text, lineHeight: 1.2, marginBottom: 4 }}>{lastGameObj.label}</div>
                <div style={{ marginTop: 8, background: 'rgba(255,255,255,0.06)', border: `1px solid ${T.border}`, borderRadius: 6, padding: '4px 9px', display: 'inline-block' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: T.dim, letterSpacing: 0.5 }}>CONTINUE →</span>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* ── Nervous System Panel ─────────────────────────────────────────────── */}
        <NervesPanel
          refreshKey={refreshKey}
          onPlay={(gameId) => handleGameSelect(GAMES.find(g => g.id === gameId) || { id: gameId, tier: 'free' })}
        />

        {/* ── Code picker ──────────────────────────────────────────────────────── */}
        <div style={{ overflowX: 'auto', display: 'flex', gap: 8, paddingBottom: 2, marginBottom: 14, scrollbarWidth: 'none' }}>
          {CODES.map(code => {
            const active = selectedCode === code.id;
            return (
              <motion.button key={code.id} whileTap={{ scale: 0.93 }} onClick={() => handleCodeSelect(code.id)}
                style={{
                  flexShrink: 0, background: active ? '#007A4D' : T.surfaceAlt,
                  border: `1px solid ${active ? '#007A4D' : T.border}`,
                  borderRadius: 99, padding: '6px 14px', cursor: 'pointer', fontFamily: T.font,
                  display: 'flex', alignItems: 'center', gap: 5,
                  boxShadow: active ? '0 2px 10px rgba(0,122,77,0.3)' : 'none',
                  transition: 'all 0.15s',
                }}>
                <span style={{ fontSize: 14 }}>{code.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: active ? '#fff' : T.text }}>{code.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* ── Category filter pills ─────────────────────────────────────────────── */}
        <div style={{ overflowX: 'auto', display: 'flex', gap: 7, paddingBottom: 2, marginBottom: 16, scrollbarWidth: 'none' }}>
          {CATS.map(cat => {
            const active = activeCat === cat.id;
            return (
              <motion.button key={cat.id} whileTap={{ scale: 0.92 }} onClick={() => setActiveCat(cat.id)}
                style={{
                  flexShrink: 0, background: active ? T.gold : T.surfaceAlt,
                  border: `1px solid ${active ? T.gold : T.border}`,
                  borderRadius: 99, padding: '5px 12px', cursor: 'pointer', fontFamily: T.font,
                  display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.15s',
                }}>
                <span style={{ fontSize: 12 }}>{cat.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: active ? '#000' : T.dim }}>{cat.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* ── Game list ─────────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: T.dim, letterSpacing: 1.5, textTransform: 'uppercase' }}>
            {showingAll ? `${filteredGames.length} ${filteredGames.length === 1 ? 'mode' : 'modes'}` : t('recommended')}
          </div>
          <div style={{ flex: 1, height: 1, background: T.border }} />
        </div>
        {shownGames.map((game, i) => <GameCard key={game.id} game={game} index={i} tier={tier} onSelect={handleGameSelect} />)}
        {!showingAll && filteredGames.length > shownGames.length && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowAllModes(true)}
            style={{ width: '100%', background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 14, padding: '14px', color: T.text, fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: T.font, marginTop: 4 }}>
            {t('showAllModes')} ({filteredGames.length}) →
          </motion.button>
        )}
        {filteredGames.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 20px', color: T.dim, fontSize: T.fontSize - 1 }}>
            No modes for this filter.{' '}
            <span style={{ cursor: 'pointer', color: T.gold }} onClick={() => setActiveCat('all')}>Show all</span>
          </div>
        )}

        {/* ── Pricing strip ─────────────────────────────────────────────────────── */}
        {(tier === TIERS.FREE && !inTrial && !isNative()) && <PricingStrip T={T} onPlanSelect={(t) => openCheckout(t)} />}

        {/* ── Trial upgrade nudge ───────────────────────────────────────────────── */}
        {inTrial && !isNative() && (
          <motion.div whileTap={{ scale: 0.98 }} onClick={() => setShowPaywall(true)}
            style={{ background: `linear-gradient(135deg,rgba(0,122,77,0.15),rgba(255,182,18,0.08))`, border: `1px solid rgba(255,182,18,0.2)`, borderRadius: T.radiusLg, padding: '14px 16px', marginTop: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 22 }}>🚀</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: T.gold, fontSize: T.fontSizeLg }}>{t('lockInTitle')}</div>
              <div style={{ fontSize: T.fontSize - 2, color: T.dim }}>{t('lockInSub')}</div>
            </div>
            <span style={{ color: T.gold, fontSize: 18 }}>›</span>
          </motion.div>
        )}

        <Footer />
      </main>

      {/* ── Bottom nav ────────────────────────────────────────────────────────── */}
      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: T.surface, borderTop: `1px solid ${T.border}`, display: 'flex', zIndex: 100, paddingBottom: 'env(safe-area-inset-bottom,0px)' }}>
        {NAV.map(item => {
          const active = navTab === item.id;
          return (
            <motion.button key={item.id} whileTap={{ scale: 0.88 }} onClick={() => handleNavTap(item.id)}
              style={{ flex: 1, background: 'none', border: 'none', padding: '10px 0 8px', color: active ? T.gold : T.dim, cursor: 'pointer', fontFamily: T.font, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, transition: 'color 0.2s', position: 'relative' }}>
              {active && (
                <motion.div layoutId="nav-active-dot"
                  style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 20, height: 2, background: T.gold, borderRadius: 99 }} />
              )}
              {NAV_ICONS[item.id]}
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 400, letterSpacing: 0.3 }}>{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      {/* ── Badges sheet ──────────────────────────────────────────────────────── */}
      <Sheet show={showBadgeGrid} onClose={() => setShowBadgeGrid(false)}>
        <div style={{ background: T.surface, borderRadius: '20px 20px 0 0', padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: T.fontSizeXl }}>{t('yourBadges')}</div>
            <button onClick={() => setShowBadgeGrid(false)} aria-label="Close badges" autoFocus style={{ background: 'none', border: 'none', color: T.text, fontSize: 24, cursor: 'pointer', minWidth: 44, minHeight: 44 }}><span aria-hidden="true">×</span></button>
          </div>
          <BadgeGrid />
          <div style={{ height: 20 }} />
        </div>
      </Sheet>

      {/* ── Paywall sheet (web only — native store build has no in-app purchase) ── */}
      {/* Play build: Google Play Billing paywall (Play policy: Google Play only, no PayFast/Paystack or links to them) */}
      <Sheet show={nativeLocked !== null && hasPlayBilling()} onClose={() => setNativeLocked(null)}>
        <StorePaywall
          T={T}
          user={user}
          lockedLabel={nativeLocked || null}
          onClose={() => setNativeLocked(null)}
          onSignIn={() => { setNativeLocked(null); setShowAuth(true); }}
          onUnlocked={() => { setNativeLocked(null); if (user) checkSubscription(user); }}
        />
      </Sheet>
      {/* AppGallery build: no in-app purchase yet, so explain the lock instead of a dead tap */}
      <Sheet show={!!nativeLocked && !hasPlayBilling()} onClose={() => setNativeLocked(null)}>
        <div style={{ textAlign: 'center', padding: '8px 4px 4px' }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>🔒</div>
          <div style={{ fontWeight: 800, fontSize: 18, color: T.text, marginBottom: 8 }}>{nativeLocked} is locked</div>
          <div style={{ color: T.dim, fontSize: 14, lineHeight: 1.5, marginBottom: 18 }}>This drill is not part of free practice. If your K53 account already includes it, sign in and it opens.</div>
          <button onClick={() => setNativeLocked(null)} style={{ minHeight: 48, width: '100%', borderRadius: 12, border: 'none', background: T.gold, color: '#060D07', fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>Back to free practice</button>
        </div>
      </Sheet>
      <Sheet show={showPaywall && !isNative()} onClose={() => setShowPaywall(false)}>
        <div style={{ background: T.surface, borderRadius: '20px 20px 0 0', padding: '24px 20px' }}>
          <div style={{ fontWeight: 800, fontSize: T.fontSizeXl, marginBottom: 4 }}>{t('unlockAccess')}</div>
          <div style={{ color: T.dim, fontSize: T.fontSize, marginBottom: 20 }}>
            {t('unlockSub')}
          </div>
          {PLANS.map(plan => (
            <motion.div key={plan.tier} whileTap={{ scale: 0.97 }}
              onClick={() => openCheckout(plan.tier)}
              style={{
                background: plan.highlight ? 'linear-gradient(135deg,#007A4D,#005a38)' : T.surfaceAlt,
                border: `1px solid ${plan.highlight ? '#007A4D88' : T.border}`,
                borderRadius: T.radiusLg, padding: '16px', marginBottom: 10, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 14,
                boxShadow: plan.highlight ? '0 6px 24px rgba(0,122,77,0.25)' : 'none',
              }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: T.fontSizeLg, color: plan.highlight ? '#fff' : T.text }}>{plan.label}</span>
                  {plan.highlight && <span style={{ background: T.gold, color: '#000', borderRadius: 6, padding: '1px 7px', fontSize: 9, fontWeight: 800, letterSpacing: 1 }}>{t('bestValue')}</span>}
                </div>
                <div style={{ fontSize: T.fontSize - 2, color: plan.highlight ? 'rgba(255,255,255,0.65)' : T.dim, marginTop: 2 }}>{plan.desc}</div>
              </div>
              <div>
                <span style={{ fontWeight: 800, fontSize: T.fontSizeXl, color: T.gold }}>{plan.price}</span>
                {plan.period && <span style={{ color: T.dim, fontSize: T.fontSize - 2 }}>{plan.period}</span>}
              </div>
            </motion.div>
          ))}
          <motion.div whileTap={{ scale: 0.97 }}
            onClick={() => openCheckout(TIERS.LIFETIME_PDP)}
            style={{ background: 'linear-gradient(135deg,#1a0d40,#0d1a40)', border: '1px solid rgba(108,71,255,0.4)', borderRadius: T.radiusLg, padding: '16px', marginBottom: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: T.fontSizeLg, color: '#fff' }}>Lifetime + PDP Prep 🎓</div>
              <div style={{ fontSize: T.fontSize - 2, color: 'rgba(200,180,255,0.65)', marginTop: 2 }}>All modes + Professional Driving modules</div>
            </div>
            <div><span style={{ fontWeight: 800, fontSize: T.fontSizeXl, color: T.gold }}>R199</span></div>
          </motion.div>
          <button onClick={() => setShowPaywall(false)} style={{ width: '100%', marginTop: 4, background: 'none', border: 'none', color: T.dim, cursor: 'pointer', fontSize: T.fontSize, padding: '10px 0', fontFamily: T.font }}>
            {t('maybeLater')}
          </button>
        </div>
      </Sheet>

      {/* ── Auth modal ─────────────────────────────────────────────────────────── */}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}

// ── Game card component ────────────────────────────────────────────────────────
function GameCard({ game, index, tier, onSelect }) {
  const T = BaseT;
  const { t } = useLang();
  const nerveId    = GAME_NERVE_MAP[game.id] || 'rules';
  const nerveColor = NERVE_COLOR_MAP[nerveId] || '#FFB612';
  const locked = (game.tier === 'pdp' && !hasPDPAccess()) || (game.tier === 'premium' && tier === TIERS.FREE);

  return (
    <motion.div
      custom={index} variants={cardVariants} initial="hidden" animate="visible"
      whileTap={!locked ? { scale: 0.975 } : {}}
      // In the store apps a locked card is tappable: it opens the Play paywall, or the
      // AppGallery explanation. On the website it stays inert, as before.
      onClick={() => (!locked || isNative()) && onSelect(game)}
      style={{
        background: T.surfaceAlt,
        border: `1px solid ${T.border}`,
        borderRadius: 16, marginBottom: 8,
        cursor: locked && !isNative() ? 'default' : 'pointer',
        opacity: locked ? 0.45 : 1,
        position: 'relative', overflow: 'hidden',
        boxShadow: !locked ? `0 1px 3px rgba(0,0,0,0.4)` : 'none',
        display: 'flex',
      }}>
      <div style={{ width: 3, flexShrink: 0, background: nerveColor, borderRadius: '16px 0 0 16px', alignSelf: 'stretch' }} />
      <div style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>
        <div style={{
          width: 52, height: 52, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: `${nerveColor}14`, margin: '10px 0 10px 12px', borderRadius: 12,
          border: `1px solid ${nerveColor}28`,
        }}>
          <span style={{ fontSize: 24 }}>{game.icon}</span>
        </div>
        <div style={{ flex: 1, minWidth: 0, padding: '12px 10px 12px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: T.fontSizeLg, lineHeight: 1.2 }}>{game.label}</span>
            {locked && (
              <span style={{
                background: 'rgba(255,255,255,0.05)', color: T.dim, borderRadius: 6,
                padding: '1px 7px', fontSize: T.fontSize - 3, border: `1px solid ${T.border}`,
              }}>{isAppGallery() ? '🔒 Locked' : isNative() ? '🔒 Premium' : <>🔒 {t('upgradeLabel')}</>}</span>
            )}
          </div>
          <div style={{ color: T.dim, fontSize: T.fontSize - 2, lineHeight: 1.45 }}>{game.desc}</div>
        </div>
        {!locked && (
          <div style={{ flexShrink: 0, width: 28, height: 28, borderRadius: '50%', background: `${nerveColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={nerveColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </div>
        )}
      </div>
    </motion.div>
  );
}




// ── Inline pricing strip ──────────────────────────────────────────────────────
function PricingStrip({ T, onPlanSelect }) {
  const { t } = useLang();
  const cols = [
    { label: 'Free',     price: 'R0',   period: '/day',  features: ['10 questions/day', '30-day trial unlimited', 'Progress tracking'], cta: t('currentPlan'), active: true,  tier: null },
    { label: 'Monthly',  price: 'R29',  period: '/mo',   features: ['Unlimited questions', 'All 7 modes', 'Badges + streaks'],           cta: 'Get Monthly',    active: false, tier: TIERS.MONTHLY },
    { label: '3 Months', price: 'R69',  period: '',      features: ['Best value', 'Unlimited + PDP Prep', 'Save R18'],                    cta: `${t('bestValue')} ✦`, active: false, tier: TIERS.BUNDLE, highlight: true },
  ];
  return (
    <div style={{ marginTop: 24, marginBottom: 4 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: T.dim, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 12 }}>
        {t('pricingTitle')}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
        {cols.map(col => (
          <motion.div key={col.label} whileTap={col.tier ? { scale: 0.96 } : {}}
            onClick={() => col.tier && onPlanSelect(col.tier)}
            style={{
              background: col.highlight ? 'linear-gradient(160deg,#007A4D22,#007A4D0a)' : T.surfaceAlt,
              border: `1px solid ${col.highlight ? '#007A4D55' : T.border}`,
              borderRadius: T.radiusLg, padding: '14px 10px',
              cursor: col.tier ? 'pointer' : 'default',
              position: 'relative', overflow: 'hidden',
              boxShadow: col.highlight ? '0 4px 20px rgba(0,122,77,0.2)' : 'none',
            }}>
            {col.highlight && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,#007A4D,#FFB612)' }} />}
            <div style={{ fontWeight: 700, fontSize: T.fontSize, marginBottom: 2 }}>{col.label}</div>
            <div style={{ marginBottom: 10 }}>
              <span style={{ fontWeight: 800, fontSize: T.fontSizeXl, color: T.gold }}>{col.price}</span>
              <span style={{ fontSize: 10, color: T.dim }}>{col.period}</span>
            </div>
            {col.features.map(f => (
              <div key={f} style={{ fontSize: 10, color: T.dim, marginBottom: 3, display: 'flex', gap: 4 }}>
                <span style={{ color: '#007A4D', flexShrink: 0 }}>✓</span>{f}
              </div>
            ))}
            <div style={{ marginTop: 10, background: col.highlight ? '#007A4D' : col.active ? T.border : T.border, borderRadius: 8, padding: '7px 6px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: col.highlight ? '#fff' : col.active ? T.dim : T.text }}>
              {col.cta}
            </div>
          </motion.div>
        ))}
      </div>
      <div style={{ textAlign: 'center', fontSize: 10, color: T.dim, marginTop: 10 }}>
        {t('pricingFooter')}
      </div>
    </div>
  );
}

// ── Exam intro screen — a calm landing instead of launching straight in ─────────
function ExamIntro({ onBack, onStart }) {
  const { t } = useLang();
  const T = BaseT;
  const facts = [
    { icon: '📝', label: t('exam_fact_q') },
    { icon: '🎯', label: t('exam_fact_pass') },
    { icon: '⏱️', label: t('exam_fact_pace') },
  ];
  return (
    <div style={{ minHeight: '100vh', background: T.bg, color: T.text, fontFamily: T.font, display: 'flex', flexDirection: 'column' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: `1px solid ${T.border}`, position: 'sticky', top: 0, background: T.surface, zIndex: 10 }}>
        <button onClick={onBack} aria-label="Back" style={{ background: 'none', border: 'none', color: T.text, fontSize: 26, lineHeight: 1, cursor: 'pointer', padding: '0 4px' }}>‹</button>
        <span style={{ fontWeight: 800, fontSize: T.fontSizeLg }}>{t('game_learner_exam')}</span>
      </header>
      <div style={{ flex: 1, padding: '28px 20px 24px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>📄</div>
        <div style={{ fontWeight: 800, fontSize: T.fontSizeXxl, marginBottom: 10, lineHeight: 1.15 }}>{t('exam_intro_title')}</div>
        <div style={{ color: T.dim, fontSize: T.fontSizeLg, lineHeight: 1.5, marginBottom: 26 }}>{t('exam_intro_sub')}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
          {facts.map(f => (
            <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: 12, background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 12, padding: '14px' }}>
              <span style={{ fontSize: 22 }}>{f.icon}</span>
              <span style={{ fontSize: T.fontSize, fontWeight: 600 }}>{f.label}</span>
            </div>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 20 }} />
        <motion.button whileTap={{ scale: 0.97 }} onClick={onStart}
          style={{ width: '100%', background: T.gold, color: '#000', border: 'none', borderRadius: 12, padding: '16px', fontWeight: 800, fontSize: T.fontSizeLg, cursor: 'pointer', fontFamily: T.font }}>
          {t('exam_intro_cta')} →
        </motion.button>
        <div style={{ textAlign: 'center', color: T.dim, fontSize: T.fontSize - 2, marginTop: 12, lineHeight: 1.4 }}>{t('exam_intro_note')}</div>
      </div>
    </div>
  );
}

