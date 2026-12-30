// Builds ios-app/www from the web app (../index.html) for the native iOS shell.
// Changes made only in the iOS copy:
//   - swaps in the original starter deck (content/starter-deck.js)
//   - bundles fonts locally (no network requests from the app)
//   - removes the service worker and web manifest (not used inside the app)
//   - loads Capacitor + the native layer (storage backup, daily reminder)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const repo = path.resolve(root, '..');
const out = path.join(root, 'www');
const nm = path.join(root, 'node_modules');

function mustReplace(s, from, to, label){
  if(typeof from === 'string' ? !s.includes(from) : !from.test(s)) throw new Error('build: marker not found: ' + label);
  return s.replace(from, to);
}

let html = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');

// 1. Deck
const deck = fs.readFileSync(path.join(root, 'content', 'starter-deck.js'), 'utf8');
const a = html.indexOf('/* ---------- Sections lookup');
const b = html.indexOf('/* ---------- Persistence ---------- */');
if(a < 0 || b < 0 || b < a) throw new Error('build: deck markers not found');
html = html.slice(0, a) + deck + '\n' + html.slice(b);
html = html.replace("const STORE_KEY = 'ripasso_fsrs_v2';   /* v2: Paul Noble core review deck */", "const STORE_KEY = 'ripasso_fsrs_v2';");
if(/Noble|"PN-/.test(html)) throw new Error('build: third-party course content still present');

// Section chips follow the deck's sections
const ids = [...deck.matchAll(/^\s*"(\d+)":\{ title:/gm)].map(m => m[1]);
const chips = ids.map(id => `  <button class="sec-chip" data-section="${id}">${id}</button>`).join('\n');
html = mustReplace(html, /(<span class="sections-label">STUDY<\/span>\n)(?:  <button class="sec-chip" data-section="\d+">\d+<\/button>\n)+/, `$1${chips}\n`, 'section chips');

// 2. Fonts
html = mustReplace(html, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link href="https:\/\/fonts\.googleapis\.com[^"]*" rel="stylesheet">/, '<link rel="stylesheet" href="fonts/fonts.css">', 'google fonts');

// 3. No service worker / manifest inside the app
html = mustReplace(html, /if\('serviceWorker' in navigator\)\{[\s\S]*?\n\}\n/, '', 'sw registration');
html = mustReplace(html, '<link rel="manifest" href="manifest.json">\n', '', 'manifest link');

// 4. App-like touch behaviour + reminder control styles
const css = `
  html, body{ -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; }
  .d-time{ background:var(--void); color:var(--bone); border:1px solid var(--d-track); border-radius:8px; padding:6px 8px; font-family:'Inter', sans-serif; font-size:14px; }
  .d-time:disabled{ opacity:.4; }
  .d-switch{ width:46px; height:28px; border-radius:14px; border:none; background:var(--d-track); position:relative; cursor:pointer; flex:none; }
  .d-switch span{ position:absolute; top:3px; left:3px; width:22px; height:22px; border-radius:50%; background:var(--bone); transition:left .15s; }
  .d-switch.on{ background:var(--signal); }
  .d-switch.on span{ left:21px; }
`;
html = mustReplace(html, '</style>', css + '</style>', 'style end');

// 5. Reminder slot on the dashboard
html = mustReplace(html, '    <div class="d-note">', '    <div id="reminderSlot"></div>\n\n    <div class="d-note">', 'dashboard note');
html = mustReplace(html, "  const start = document.getElementById('dashStart');",
  "  if(window.RipassoNative) window.RipassoNative.renderReminder(document.getElementById('reminderSlot'));\n  const start = document.getElementById('dashStart');", 'dashboard start');

// 5b. Touch wording instead of keyboard shortcuts
html = mustReplace(html, 'SPACE TO REVEAL · 1–4 TO GRADE · TAP ? FOR SECTION CONTEXT', 'TAP THE CARD TO REVEAL · TAP ? FOR GRAMMAR NOTES', 'footer hint');

// 6. Capacitor runtime + native layer before the app script
html = mustReplace(html, '\n<script>\n', '\n<script src="capacitor.js"></script>\n<script src="plugins/preferences.js"></script>\n<script src="plugins/local-notifications.js"></script>\n<script src="native.js"></script>\n<script>\n', 'app script');

// Write
fs.rmSync(out, { recursive:true, force:true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive:true });
fs.mkdirSync(path.join(out, 'plugins'), { recursive:true });
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(root, 'src', 'native.js'), path.join(out, 'native.js'));
fs.copyFileSync(path.join(nm, '@capacitor/core/dist/capacitor.js'), path.join(out, 'capacitor.js'));
fs.copyFileSync(path.join(nm, '@capacitor/preferences/dist/plugin.js'), path.join(out, 'plugins/preferences.js'));
fs.copyFileSync(path.join(nm, '@capacitor/local-notifications/dist/plugin.js'), path.join(out, 'plugins/local-notifications.js'));

const fonts = [
  ['Cormorant Garamond', 'cormorant-garamond', '400', 'normal'],
  ['Cormorant Garamond', 'cormorant-garamond', '500', 'normal'],
  ['Cormorant Garamond', 'cormorant-garamond', '400', 'italic'],
  ['IBM Plex Mono', 'ibm-plex-mono', '400', 'normal'],
  ['IBM Plex Mono', 'ibm-plex-mono', '500', 'normal'],
  ['Inter', 'inter', '400', 'normal'],
  ['Inter', 'inter', '500', 'normal'],
  ['Inter', 'inter', '600', 'normal'],
];
let fcss = '/* Fonts bundled from @fontsource (SIL Open Font License 1.1) */\n';
for(const [family, pkg, w, style] of fonts){
  for(const sub of ['latin']){
    const file = `${pkg}-${sub}-${w}-${style}.woff2`;
    const src = path.join(nm, '@fontsource', pkg, 'files', file);
    if(!fs.existsSync(src)) continue;
    fs.copyFileSync(src, path.join(out, 'fonts', file));
    fcss += `@font-face{font-family:'${family}';font-style:${style};font-weight:${w};font-display:block;src:url(${file}) format('woff2');}\n`;
  }
}
fs.writeFileSync(path.join(out, 'fonts', 'fonts.css'), fcss);
for(const pkg of ['cormorant-garamond', 'ibm-plex-mono', 'inter']){
  const lic = path.join(nm, '@fontsource', pkg, 'LICENSE');
  if(fs.existsSync(lic)) fs.copyFileSync(lic, path.join(out, 'fonts', `LICENSE-${pkg}.txt`));
}
console.log('www built:', fs.readdirSync(out).join(', '));
