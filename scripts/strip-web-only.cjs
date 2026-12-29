// Runs after `vite build --mode capacitor`, before `cap sync`: removes from the app bundle
// everything that shows web prices or web payment methods (store payment rules). The
// website build is not touched.
//
// Markers in index.html and public/*.html:
//   <!-- web-only -->  ... <!-- /web-only -->    dropped from BOTH store apps
//   <!-- play-only --> ... <!-- /play-only -->   dropped from the AppGallery app as well
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || 'dist';
const store = process.env.APP_STORE === 'appgallery' ? 'appgallery' : 'play';

// Website marketing pages: never linked from the app screens, and full of web pricing.
const WEB_PAGES = /^(pricing|landing|k53-[a-z0-9-]+)\.html$|^sitemap\.xml$/;

const block = (tag) => new RegExp(`<!--\\s*${tag}\\s*-->[\\s\\S]*?<!--\\s*/${tag}\\s*-->`, 'g');

for (const name of fs.readdirSync(dir)) {
  const file = path.join(dir, name);
  if (WEB_PAGES.test(name)) { fs.unlinkSync(file); continue; }
  if (!name.endsWith('.html')) continue;
  let html = fs.readFileSync(file, 'utf8')
    .replace(block('web-only'), '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  if (store === 'appgallery') html = html.replace(block('play-only'), '');
  fs.writeFileSync(file, html);
  // Fail the build rather than ship a price or a web payment prompt.
  const bad = html.match(/\bR ?(29|69|149|199)\b|Pay via|paid through (Paystack|PayFast)|checkout\?plan/i);
  if (bad) throw new Error(`[strip-web-only] ${name} still contains "${bad[0]}"`);
}
console.log(`[strip-web-only] ${store}: web pricing removed from ${dir}`);
