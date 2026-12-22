# K53 DrillMaster: Google Play + Huawei AppGallery readiness

Updated 2026-12-22. App id `za.co.k53drillmaster`, Capacitor 8 Android project in `android/`.

## Already in place (checked in code)

| Item | State |
|------|-------|
| Native project | `android/` exists, Capacitor 8, minSdk 24, target/compile SDK 36 (meets Play's current target rule) |
| Build mode | `vite build --mode capacitor` skips the PWA service worker for the native shell |
| Permissions | INTERNET only. No location, camera, contacts |
| Payments | In the native app the paywall shows no checkout and no outside payment link (`isNative()` in FreemiumGate + App). Meets Play's billing rule: digital content cannot link to Paystack/PayFast from inside a Play app |
| Push | `@capacitor/push-notifications` is installed but not used in `src/`; no `google-services.json`, so the app has no Google services dependency. Good for AppGallery (Huawei phones have no Google services) |
| Privacy policy | `https://k53drillmaster.co.za/privacy.html` (hosting and analytics names corrected Dec 22: Cloudflare, not Vercel) |
| Account deletion URL | `https://k53drillmaster.co.za/delete-account.html` (new Dec 22). Settings links to it |
| Version | versionCode 1, versionName 1.0 (fine for a first upload) |
| Languages | English, Afrikaans, isiXhosa interface |

## Owner steps (only Nanda can do these)

1. **Developer accounts.** Google Play Console (USD 25 once). Huawei AppGallery Connect (free; company verification for Mirembe Muse (Pty) Ltd).
2. **Upload key.** Create one release keystore and keep it in two safe places (losing it means you can never update the app). Use Play App Signing so Google holds the app signing key.
3. **Build machine.** This laptop has no Java (JDK 21) and no Android SDK, so it cannot build the AAB/APK yet. Options: install Android Studio (heavy for this laptop), or build on another machine. Commands once installed: `npx vite build --mode capacitor && npx cap sync android && cd android && gradlew bundleRelease` (Play) and `gradlew assembleRelease` (AppGallery takes an APK or AAB).
4. **Play closed test.** Registering as an organisation (Mirembe Muse (Pty) Ltd, needs a free D-U-N-S number) avoids this rule. New personal accounts must run a closed test with at least 12 testers for 14 days before production. Driving school partners and their learners are a natural group for this.
5. **Store forms.** Data safety (collects: email for sign-in, app activity/progress, crash and analytics data; shared with processors only; deletion URL above). Content rating questionnaire. Target audience: 16 and over (learner licence age), not designed for children.
6. **Listing assets.** 512x512 icon, 1024x500 feature graphic, at least 2 phone screenshots (Capture Studio in JarvisOS can make these), short and full description.

## Known gaps to decide

- **Paid users on the app.** The native app hides checkout, so a learner can only upgrade on the website. Signed-in web purchases must unlock the app too (check that tier syncs from the account, not only localStorage). If in-app purchase is wanted later, that means Google Play Billing on Play and Huawei IAP on AppGallery.
- **Self-serve deletion.** Deletion is by email request today, which the deletion page explains. A one-tap in-app delete (soft delete on the server) would be stronger.
- **Questions in isiXhosa.** The interface is translated; the 2,451 questions are English. Translating them needs a fluent isiXhosa reviewer, because a mistranslated road rule is worse than English.
