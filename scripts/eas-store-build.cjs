// EAS cloud build hook (package.json "eas-build-post-install"): runs on Expo's servers
// after `npm ci`, never on the laptop. Builds the web bundle for the native shell and
// syncs it into android/ for the store set by the EAS profile (eas.json APP_STORE).
//
// AppGallery: Huawei phones have no Google services, and Google Play Billing must not
// ship there, so the native half of @capgo/native-purchases is left out via Capacitor's
// `includePlugins`. Its JS stays in the bundle but never runs (hasPlayBilling() is false).
const { execSync } = require('child_process');
const fs = require('fs');

const store = process.env.APP_STORE === 'appgallery' ? 'appgallery' : 'play';
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, VITE_APP_STORE: store } });

if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
  // Without these the app cannot sign in, so purchases could never be tied to a learner.
  throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing from the EAS environment');
}

if (store === 'appgallery') {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const plugins = Object.keys({ ...pkg.dependencies })
    // push-notifications is unused and pulls in Firebase (Google services): not on Huawei.
    .filter((n) => n.startsWith('@capacitor/') && !['@capacitor/core', '@capacitor/android', '@capacitor/cli', '@capacitor/ios', '@capacitor/push-notifications'].includes(n));
  const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
  cfg.includePlugins = plugins;
  fs.writeFileSync('capacitor.config.json', JSON.stringify(cfg, null, 2));
  console.log('[eas-store-build] appgallery: native plugins', plugins.join(', '));
}

console.log(`[eas-store-build] building the ${store} bundle`);
run('npx vite build --mode capacitor');
run('npx cap sync android');
