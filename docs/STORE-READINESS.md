# K53 DrillMaster: Google Play + Huawei AppGallery readiness

Updated 2026-12-29. App id `za.co.k53drillmaster`, Capacitor 8 Android project in `android/`, built on Expo's servers (EAS project `mirembe-muse/k53-drill-master`). Nothing is built on the laptop. Store policy links below were read on 2026-12-29.

## 1. What is in the build

| Item | State (checked in code unless said) |
|---|---|
| Target / compile SDK | 36, minSdk 24. Play needs 36 for new apps from 31 Aug 2026 ([rule](https://developer.android.com/google/play/requirements/target-sdk)) |
| 16 KB pages | Previous binaries passed. No native code added since. Re-check the new AAB ([rule](https://developer.android.com/guide/practices/page-sizes)) |
| Permissions | `INTERNET` (sign-in, plans, AI, community), `VIBRATE` (answer feedback, `src/utils/haptics.js`), and `com.android.vending.BILLING` from the billing library in the Play build only. Confirm on the new AAB: Play Console lists them on upload |
| Notifications / Firebase | Both notification plugins removed |
| Icon and launch screen | K53 logo (`res/drawable-nodpi/k53_logo.png`). Builds before 29 Dec carried the default Capacitor icon: do not upload them |
| Deep link | `za.co.k53drillmaster://auth-callback` (sign-in) |
| Payments, Play | Google Play Billing only. No web prices, web checkout or web payment names on any app screen. `scripts/strip-web-only.cjs` removes web pricing from the bundled pages and fails the build if any is left ([rule](https://support.google.com/googleplay/android-developer/answer/9858738)) |
| Payments, AppGallery | No purchase of any kind. Locked drills say they are locked |
| AI answers | "Report this AI answer" under every explanation ([rule](https://support.google.com/googleplay/android-developer/answer/13985936)) |
| Community posts | Report and block on Pass Wall, DLTC Tips and Community Q&A; community rules in Terms 7A ([rule](https://support.google.com/googleplay/android-developer/answer/9876937)) |
| Account deletion | Settings, "Delete my account", then email request. Web: `https://www.k53drillmaster.co.za/delete-account.html` ([rule](https://support.google.com/googleplay/android-developer/answer/13327111)) |
| Privacy policy | `https://www.k53drillmaster.co.za/privacy.html` |

**Google services in the app and the Huawei answer for each**

| Google dependency | Play build | AppGallery build |
|---|---|---|
| Play Billing | yes | left out (Huawei IAP later) |
| Firebase push | removed | removed |
| Google sign-in | web sign-in in the phone browser, not a Google SDK | same; email link or password is the fallback |
| Maps, Play Integrity | not used | not used |

## 2. Listing text (owner to approve)

**App name** (30 max): `K53 DrillMaster`
**Category:** Education. **Contact:** hello@creativelynanda.co.za. **Website:** https://www.k53drillmaster.co.za

**Short description** (80 max), both stores:

> Practise for your SA learner's licence with drills, signs and mock exams.

**Full description, Google Play**

> Your learner's licence is the first door to the road. Walk through it ready.
>
> K53 DrillMaster is a South African study companion built in East London for learners who want to understand the road, not just memorise it.
>
> WHAT YOU PRACTISE
> - Road signs and road markings, with sign pictures
> - Rules of the road
> - Vehicle controls
> - Full mock exams in the 64 question format, marked section by section
> - Licence codes 1, 8, 10 and 14, with PDP preparation for professional drivers
> - Weak spot drills that bring back what you keep missing
>
> MADE FOR HERE
> The interface speaks English, Afrikaans and isiXhosa. Questions are in English. The core drills travel with you on the phone, so you can practise on the taxi or at home. Signing in and community features need data.
>
> LEARN TOGETHER
> Share a pass on the Pass Wall, ask a question in Community Q&A and read tips about testing centres.
>
> FREE TO START
> Your first 30 days include unlimited practice questions. After that, a daily number of free questions continues. Premium, bought through Google Play, opens unlimited questions and the advanced drills.
>
> PLEASE NOTE
> K53 DrillMaster is an independent study aid by Mirembe Muse (Pty) Ltd. It is not affiliated with, endorsed by or connected to the Department of Transport, any driving licence testing centre or any other government body. It does not guarantee a pass. Always study the official manuals as well.
>
> Note on plans: the monthly and 3 month plans renew automatically until you cancel in the Play Store.

**Full description, AppGallery:** the same text with the last sentence of FREE TO START removed (from "Premium, bought through Google Play") and the whole "Note on plans" paragraph removed.

Do not add an AI tutor line until the `ai-explain` function is deployed (section 5). Once it is, add: "Ask the AI tutor why an answer is right. AI can be wrong, and you can report any answer."

## 3. Data safety (Play) and privacy answers (AppGallery)

Definitions: [Google's Data safety help](https://support.google.com/googleplay/android-developer/answer/10787469). Service providers working on our behalf do not count as "sharing".

- Collects data: **yes**. Shares data with third parties: **no** (Cloudflare, Supabase, Anthropic, Resend, Sentry, Google and PostHog act as service providers).
- Encrypted in transit: **yes**. Users can request deletion: **yes**, URL above.

| Play data type | What it is here | Required or optional | Purpose |
|---|---|---|---|
| Email address | sign-in | optional (free use needs no account) | account management, app functionality |
| Name | comes with Google sign-in; school dashboard names | optional | account management |
| User IDs | account id on plans and posts | optional | app functionality |
| Purchase history | plan bought (Play build only) | optional | app functionality |
| Other user-generated content | community posts, reports, feedback | optional | app functionality |
| App interactions | weekly challenge scores; Google Analytics and PostHog only after "Accept all" | optional | app functionality, analytics |
| Crash logs, diagnostics | Sentry script in `index.html` | required | app functionality |
| Device or other IDs | random id from the feedback button; analytics ids after consent | optional | analytics |

Not collected: location, contacts, photos, files, audio, financial card details, health, messages. Study progress stays on the phone.

## 4. Forms

**Content rating (IARC):** category Education / reference. Violence, sexual content, bad language, drugs, gambling: none (drink-driving limits appear as road law). Users can interact or share content: **yes**. Shares location: no. Digital purchases: **yes on Play, no on AppGallery**.

**Target audience:** 16-17 and 18 and over. Not designed for children. Choose no group under 13. Google says 16-17 may count as children in some places ([rule](https://support.google.com/googleplay/android-developer/answer/9867159)); the app asks for parent or guardian consent under 18 at sign-in.

**Other declarations:** Ads: no. Government app: no. Financial features: none. Health: none.

**Not affiliated with government:** keep the sentence in both descriptions; it is also in the app footer, disclaimer, terms and feature graphic. No coat of arms is used ([rule](https://support.google.com/googleplay/android-developer/answer/9888374)).

**Privacy and deletion pages:** the updated text (Google Play payments, community posts, reports) is on this branch and is **not live until the branch is deployed**. Deploy before submitting.

**Handling a deletion request** (30 days): remove the person's sign-in account and personal data in Supabase, keeping payment records for 5 years. Rows in `subscribers`, `play_purchases` and community tables point at the account. The company rule is soft delete only, so decide the procedure (anonymise the account and fields) before the first request.

**Handling a content report:** it arrives in JarvisOS, Engineering feedback, starting `[CONTENT REPORT]`. To remove a post, set `deleted_at` on that row in the K53 Supabase project.

## 5. Server set-up before submitting

1. **SQL:** run `supabase/migrations/20261229090000_play_billing.sql` in the K53 SQL Editor (project `msmtlyhlkxgsjkvctyxo`). Additive: `subscribers.source`, table `play_purchases`, trigger `subscribers_source_reset`.
2. **Deploy** the branch to the deploy branch (`feat/cloudflare-workers`).
3. **Google Cloud:** enable the Google Play Android Developer API, create a service account and JSON key. Play Console, Users and permissions: invite its email with *View financial data* and *Manage orders and subscriptions*.
4. **Worker secrets** (`npx wrangler secret put NAME`): `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, `PLAY_RTDN_SECRET` (long random string). Already needed by the web app, confirm they exist: `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL` or `VITE_SUPABASE_URL`.
5. **Notifications:** Pub/Sub topic `k53-play-rtdn`; grant `google-play-developer-notifications@system.gserviceaccount.com` *Pub/Sub Publisher*; push subscription to `https://www.k53drillmaster.co.za/api/play-billing/rtdn?secret=<PLAY_RTDN_SECRET>`; put the topic name in Play Console, Monetisation setup, and send a test notification.
6. **AI tutor:** the `ai-explain` function answered "not found" on 29 Dec, so "Explain This" fails today, on the web too. Deploy it (`supabase functions deploy ai-explain --project-ref msmtlyhlkxgsjkvctyxo`) with secret `ANTHROPIC_API_KEY`. It has no per-user limit on the server: add one, or accept the spending risk.
7. **Supabase Auth:** Email provider with password sign-in enabled; redirect URL `za.co.k53drillmaster://auth-callback` on the allow list.

Until steps 3 and 4 are done, `/api/play-billing/verify` answers 503 and Google refunds unconfirmed purchases after 3 days.

## 6. Reviewer sign-in instructions

Create first (Supabase, Authentication, Users, Add user): an email you control such as a `store.review@` address, a strong password, auto-confirm on. Leave it on the free plan. A one-time email link is not reusable, so give the password ([rule](https://support.google.com/googleplay/android-developer/answer/15748846)). Type the password only into the console.

Paste into Play Console, App content, App access (and AppGallery review notes):

> Free practice needs no account: tap "Start Free", finish the three setup screens, and use any drill.
> To sign in: tap "Sign in" at the top right, tick the age box, tap "Sign in with a password", enter the email and password given here, tap "Sign in".
> Premium plans (Google Play only): on the home screen tap "Show all modes", then tap a drill marked "Premium" such as Hybrid Gauntlet. The Google Play plan screen opens. It is also under "You", "Your Plan", "See plans".

For AppGallery, replace the last paragraph with: "Drills marked Locked are not part of free practice. There is no purchase in this app."

## 7. Graphics

| Asset | Size | How to make it (from the repo root) |
|---|---|---|
| Play icon | 512x512, 32-bit PNG ([rule](https://support.google.com/googleplay/android-developer/answer/9866151)) | `ffmpeg -i public/favicon.jpg -vf scale=512:512 -pix_fmt rgba docs/store/icon-512.png` |
| AppGallery icon | 216x216 (Huawei size not verified) | `ffmpeg -i public/favicon.jpg -vf scale=216:216 -pix_fmt rgba docs/store/icon-216.png` |
| Feature graphic | 1024x500, no alpha | Screenshot `docs/store/feature-graphic.html` at 1024x500 with headless Edge: `msedge --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=1024,500 --screenshot=C:\dev\k53-billing\docs\store\feature-raw.png file:///C:/dev/k53-billing/docs/store/feature-graphic.html`, then `ffmpeg -i docs/store/feature-raw.png -pix_fmt rgb24 docs/store/feature-1024x500.png`. Check the size is exactly 1024x500 |

(`public/favicon.jpg` is really a 1024x1024 PNG file with a .jpg name.)

**Screenshots: retake all of them.** The August set in JarvisOS `public/k53_and_sanyu_app_screenshots/` was taken in the Huawei browser. Install the new APK and capture, with the demo account, at least 4: (1) home with the drill list, (2) a road signs question, (3) a mock exam question, (4) a mock exam result, (5) the language choice, (6) vehicle controls. Between 320 and 3840 px, longer side at most 2.3 times the shorter. Show no real names, no other people's posts, no prices.

## 8. Upload checklist: Google Play

1. Play Console (Mirembe Muse organisation account), **Create app**: name K53 DrillMaster, English (South Africa or UK), App, Free. Accept declarations.
2. **Testing, Internal testing, Create release.** Accept Play App Signing. Upload the new `play` AAB by hand. Save, review, roll out.
3. **Testers** tab: add your Google account; open the opt-in link on the phone.
4. **Setup, License testing:** add the same account.
5. **Monetise, Payments profile:** set up the merchant account.
6. **Monetise, Products, Subscriptions:** create `k53_monthly`, add base plan `monthly` (auto-renewing, 1 month, R29), activate.
7. Create `k53_three_months`, base plan `three-months` (auto-renewing, 3 months, R69), activate.
8. **One-time products:** create `k53_lifetime` (R149), activate.
9. Create `k53_lifetime_pdp` (R199), activate.
10. Do section 5 (service account, secrets, notifications). Install from the internal test link and make one test purchase of each product; check the drill unlocks, then Restore purchases.
11. **Grow, Store listing:** name, short and full description, icon 512, feature graphic, phone screenshots.
12. **Store settings:** category Education, contact email and website.
13. **Policy, App content:** privacy policy URL, App access (section 6), Ads (no), Content rating, Target audience, Data safety (section 3, with the deletion URL), Government apps (no), Financial features (none), Health (none).
14. **Production, Countries:** South Africa.
15. **Production, Create release:** promote the tested build, add release notes "First release.", send for review.

The 12 tester, 14 day closed test is stated for new personal accounts ([rule](https://support.google.com/googleplay/android-developer/answer/14151465)); the page does not mention organisation accounts. If the console asks for it, it will say so on the Dashboard.

Product note: the website sells the 3 month plan once-off; on Play it renews every 3 months.

## 9. Upload checklist: Huawei AppGallery

Huawei's rules pages returned no text on 29 Dec, so Huawei requirements here are **not verified**. Follow what AppGallery Connect asks for.

1. AppGallery Connect, **My apps, New app**: Android, APK, name K53 DrillMaster, category Education.
2. **App information:** short and full description (AppGallery versions), icon, screenshots, feature graphic if asked.
3. **Version information:** upload the new `appgallery` APK. Package must read `za.co.k53drillmaster`.
4. Distribution countries: South Africa. Price: free. In-app purchases: none.
5. Privacy policy URL; account deletion URL if asked.
6. Content rating / age questionnaire: as in section 4, with no digital purchases.
7. Review notes: section 6 (AppGallery wording) plus the reviewer account.
8. Test the APK on a real Huawei phone (sign-in by email link and password, a drill, a mock exam), then submit.

## 10. Builds

From any folder (the helper reads the Expo token without printing it). One at a time:

```
node C:/Users/nanda/cf-scratch/eas-run.mjs C:/dev/k53-billing build -p android --profile play --non-interactive --no-wait
node C:/Users/nanda/cf-scratch/eas-run.mjs C:/dev/k53-billing build -p android --profile appgallery --non-interactive --no-wait
```

`play-apk` gives an installable copy of the Play build for phone testing (billing only works when installed from Play).

## 11. Known gaps

- **Nothing has run on a phone yet.**
- **Huawei payments:** Huawei IAP needs its own merchant sign-up.
- **Paywall and report wording** are English only; payment wording needs a fluent Afrikaans and isiXhosa reviewer.
- **PDP on the 3 month plan:** the website says "Unlimited + PDP Prep" but `hasPDPAccess()` opens PDP only for Lifetime + PDP and group plans (and during the trial). Make the two match.
- **Website claim:** the FAQ data in `index.html` says all question content is available in three languages. Questions are English only. Correct it (web only; it is stripped from the app).
- **Support number:** sign-in box uses +27 84 291 6742, legal pages use +27 69 514 7755. Confirm both are yours.
- **Voice Mode** speech input does not work inside an Android app view; it falls back to tap answers.
- **Study Battle** nicknames have no report button (private rooms joined by code).
- **In-app deletion** is an email request. A one-tap request would be stronger if Play questions it.
- **Feedback button** floats over the bottom of the screen; check it does not cover the "You" tab on a small phone.
