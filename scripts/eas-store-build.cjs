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

// Capacitor 8 compiles with Java 21; EAS images ship Java 17 (Dec 2026). Fetch Temurin 21
// on the build server and point Gradle at it (Gradle starts on 17, builds on 21).
// Linux cloud builder only: never touches the laptop.
if (process.platform === 'linux') {
  const os = require('os');
  const path = require('path');
  const dir = path.join(os.homedir(), 'jdk21');
  if (!fs.existsSync(path.join(dir, 'bin', 'java'))) {
    fs.mkdirSync(dir, { recursive: true });
    run(`curl -fsSL "https://api.adoptium.net/v3/binary/latest/21/ga/linux/x64/jdk/hotspot/normal/eclipse" | tar -xz -C "${dir}" --strip-components=1`);
  }
  run(`"${path.join(dir, 'bin', 'java')}" -version`);
  const props = path.join('android', 'gradle.properties');
  const lines = fs.readFileSync(props, 'utf8').split(/\r?\n/).filter((l) => !l.startsWith('org.gradle.java.home='));
  lines.push(`org.gradle.java.home=${dir}`);
  fs.writeFileSync(props, lines.join('\n') + '\n');
  console.log('[eas-store-build] Gradle will build with', dir);
}
