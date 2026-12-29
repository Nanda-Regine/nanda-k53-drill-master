# K53 DrillMaster: Google Play + Huawei AppGallery readiness

Updated 2026-12-29. App id `za.co.k53drillmaster`, Capacitor 8 Android project in `android/`, built on Expo's servers (EAS project `mirembe-muse/k53-drill-master`). Nothing is built on the laptop.

## Already in place (checked in code)

| Item | State |
|------|-------|
| Native project | `android/` exists, Capacitor 8, minSdk 24, target/compile SDK 36 (meets Play's current target rule) |
| Builds | `eas.json` profiles: `play` (AAB for Play), `play-apk`, `appgallery` (APK for Huawei). `scripts/eas-store-build.cjs` builds the bundle and runs `cap sync` in the cloud. Signing key held by EAS (created Nov 1 2026); versionCode is managed by EAS and goes up by itself |
| Build mode | `vite build --mode capacitor` skips the PWA service worker for the native shell |
| Permissions | INTERNET, plus `com.android.vending.BILLING` in the Play build (added by the billing library). No location, camera, contacts |
| Payments, Play build | Google Play Billing only (`src/utils/playBilling.js`, `StorePaywall.jsx`). Purchases are checked by the server with Google (`/api/play-billing/verify`) before anything unlocks. No PayFast/Paystack checkout or link inside the app |
| Payments, AppGallery build | No in-app purchase yet (the lock message explains); Play Billing and Firebase push are left out of the Huawei APK |
| Paid on the web | A learner who paid on the website and signs in gets the same plan in the app (read from `subscribers`) |
| Privacy policy | `https://www.k53drillmaster.co.za/privacy.html` (names Google Play for in-app payments) |
| Account deletion URL | `https://www.k53drillmaster.co.za/delete-account.html`. Settings links to it; it tells Play subscribers to cancel in the Play Store |
| Languages | English, Afrikaans, isiXhosa interface. The paywall wording is English only for now (see gaps) |

## Google Play Console: products to create (IDs must match exactly)

Monetize → Products. Prices are a suggestion matching the website; Google's fee (15% on the first USD 1M a year) comes out of these.

| Type | Product ID | Base plan ID | Billing | Suggested price | Unlocks |
|------|-----------|--------------|---------|-----------------|---------|
| Subscription | `k53_monthly` | `monthly` | auto-renew every 1 month | R29 | monthly |
| Subscription | `k53_three_months` | `three-months` | auto-renew every 3 months | R69 | bundle |
| One-time product | `k53_lifetime` | n/a | once | R149 | lifetime |
| One-time product | `k53_lifetime_pdp` | n/a | once | R199 | lifetime + PDP |

Note: on the website the 3-month plan is a once-off payment; on Play it renews every 3 months. Say so in the listing.

## Server set-up for Play Billing (once)

1. **Database.** Run `supabase/migrations/20261229090000_play_billing.sql` in the K53 Supabase SQL Editor (project `msmtlyhlkxgsjkvctyxo`). Additive only.
2. **Service account.** Google Cloud → create a service account + JSON key. Play Console → Users and permissions → invite its email with *View financial data* and *Manage orders and subscriptions*. Then `npx wrangler secret put GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (paste the JSON). Never commit it.
3. **Notifications (RTDN).** Google Cloud Pub/Sub: topic `k53-play-rtdn`; grant `google-play-developer-notifications@system.gserviceaccount.com` *Pub/Sub Publisher*; push subscription to `https://www.k53drillmaster.co.za/api/play-billing/rtdn?secret=<PLAY_RTDN_SECRET>`. `npx wrangler secret put PLAY_RTDN_SECRET` (a long random string). Play Console → Monetization setup → topic name → *Send test notification* (the server answers 200, ignored).
4. Until 2 and 3 are done, `/api/play-billing/verify` answers 503 and nothing unlocks; purchases are refunded by Google after 3 days, so no learner pays for nothing.

## Owner steps (only Nanda can do these)

1. **Create the app** in Play Console (org account Mirembe Muse (Pty) Ltd, so no 12-tester closed test). Upload the first AAB by hand to *Internal testing* (Google requires the first upload by hand). Billing only works when the app is installed from Play, so test purchases on the internal track with a licence-tester Google account (Settings → License testing).
2. **Store forms.** Data safety (collects: email for sign-in, app activity/progress, purchase history, crash and analytics data; shared with processors only; deletion URL above). Content rating questionnaire. Target audience: 16 and over (learner licence age), not designed for children. Financial features: none (in-app purchases are not a financial feature).
3. **Listing assets.** 512x512 icon, 1024x500 feature graphic, at least 2 phone screenshots (`public/k53_and_sanyu_app_screenshots/` in JarvisOS), short and full description.
4. **AppGallery Connect.** Upload the `appgallery` APK, same listing, category Education.

## Known gaps to decide

- **Huawei payments.** AppGallery needs Huawei IAP (own merchant sign-up). Next step after Play.
- **Paywall wording in Afrikaans and isiXhosa.** Payment wording needs a fluent reviewer before it is translated.
- **PDP on the 3-month plan.** The website price strip says "Unlimited + PDP Prep" for 3 months, but `hasPDPAccess()` only opens PDP for Lifetime + PDP and group plans. Pick one and make both match.
- **Self-serve deletion.** Deletion is by email request today, which the deletion page explains. A one-tap in-app delete (soft delete on the server) would be stronger.
- **Questions in isiXhosa.** The interface is translated; the 2,451 questions are English. Translating them needs a fluent isiXhosa reviewer, because a mistranslated road rule is worse than English.
