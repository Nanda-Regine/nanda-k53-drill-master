/* K53 DrillMaster consent-gated analytics (POPIA; GDPR for EU visitors).
 * Nothing that tracks (Google Tag Manager, Google Analytics 4, PostHog) loads until the
 * visitor chooses "Accept all". Default is denied. Cloudflare Web Analytics is cookieless
 * and is loaded separately by the app. Choice is kept in localStorage under k53_cookie_consent.
 * window.k53CookieSettings() clears the choice and shows the banner again.
 */
(function () {
  var KEY = 'k53_cookie_consent';
  var GTM_ID = 'GTM-KF2HMVLN';
  var GA_ID = 'G-B8GYJWTM6F';
  var PH_KEY = 'phc_IbF9JpXRFHOBJ2s5dJWsmiqoop50yD8RlepKS4FPun1';
  var PH_HOST = 'https://us.i.posthog.com';
  var loaded = false;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied', functionality_storage: 'granted', security_storage: 'granted'
  });

  function getChoice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setChoice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function addScript(src) {
    var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s);
  }

  function loadAnalytics() {
    if (loaded) return; loaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    // Google Tag Manager
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    addScript('https://www.googletagmanager.com/gtm.js?id=' + GTM_ID);
    // Google Analytics 4
    addScript('https://www.googletagmanager.com/gtag/js?id=' + GA_ID);
    gtag('js', new Date()); gtag('config', GA_ID);
    // PostHog (official snippet loader)
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]);t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+" (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys getNextSurveyStep onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init(PH_KEY, { api_host: PH_HOST, person_profiles: 'identified_only' });
  }

  function removeBanner() { var b = document.getElementById('k53-consent'); if (b) b.remove(); }

  function choose(v) {
    setChoice(v); removeBanner();
    if (v === 'all') loadAnalytics();
  }

  function showBanner() {
    if (document.getElementById('k53-consent')) return;
    var b = document.createElement('div');
    b.id = 'k53-consent';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-labelledby', 'k53-consent-title');
    b.setAttribute('aria-describedby', 'k53-consent-desc');
    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:10001;background:#111118;border-top:1px solid #3a3a4a;color:#eeeef5;padding:16px 18px calc(16px + env(safe-area-inset-bottom,0px));font:14px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    b.innerHTML =
      '<div style="max-width:620px;margin:0 auto">' +
      '<p id="k53-consent-title" style="font-weight:700;margin:0 0 4px">Your data, your choice</p>' +
      '<p id="k53-consent-desc" style="margin:0 0 12px;color:#c8ccdb">We use what is needed to run the app. With your OK we also use Google Analytics, Google Tag Manager and PostHog to see which drills help learners most. They stay off unless you choose &ldquo;Accept all&rdquo;. <a href="/privacy.html" style="color:#FFB612">Privacy Policy</a></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" data-c="all" style="flex:1;min-height:44px;border:0;border-radius:10px;background:#FFB612;color:#060D07;font-weight:700;font-size:15px;cursor:pointer">Accept all</button>' +
      '<button type="button" data-c="essential" style="flex:1;min-height:44px;border:1px solid #9499b0;border-radius:10px;background:transparent;color:#eeeef5;font-size:15px;cursor:pointer">Essential only</button>' +
      '</div></div>';
    b.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button[data-c]') : null;
      if (t) choose(t.getAttribute('data-c'));
    });
    document.body.appendChild(b);
  }

  window.k53CookieSettings = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    showBanner();
  };

  var c = getChoice();
  if (c === 'all') loadAnalytics();
  else if (c !== 'essential') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showBanner);
    else showBanner();
  }
})();
