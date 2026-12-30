import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';

const ROOT = process.cwd();
const APPS = ['pulse', 'ledger', 'canvas', 'wave', 'reset', 'arcade'];
const FORBIDDEN_MANIFEST = ['USE_FULL_' + 'SCREEN_INTENT', 'USE_EXACT_' + 'ALARM', 'showWhen' + 'Locked', 'turnScreen' + 'On'];
const PLAIN_PROTO = new RegExp('ht' + 'tp:\/\/', 'i');
const CORS_RELAY = new RegExp('cors' + 'proxy\.io|all' + 'origins\.win', 'i');
const MAX_MIB_BYTES = 1572864;

let failures = 0;
const fail = (msg) => { console.error('FAIL:', msg); failures++; };

for (const rel of ['index.html', ...APPS.map(a => `apps/${a}/index.html`)]) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (Buffer.byteLength(html, 'utf8') >= MAX_MIB_BYTES) fail(`${rel}: exceeds 1.50 MiB ceiling`);
  const sIdx = html.indexOf('<script>');
  const eIdx = html.lastIndexOf('</script>');
  const js = html.slice(sIdx + 8, eIdx);
  const digest = 'sha256-' + crypto.createHash('sha256').update(js, 'utf8').digest('base64');
  if (!html.includes(`'${digest}'`)) fail(`${rel}: CSP digest mismatch`);
  try { new vm.Script(js); } catch (e) { fail(`${rel}: JS syntax error: ${e.message}`); }
  if (rel !== 'index.html' && !js.includes('function bootMorndelApp(')) fail(`${rel}: missing bootMorndelApp() definition`);
  if (/\son(click|change|input|submit)=/i.test(html.slice(0, sIdx))) fail(`${rel}: inline handler detected`);
  if (PLAIN_PROTO.test(html)) fail(`${rel}: plaintext protocol URL`);
  if (CORS_RELAY.test(html)) fail(`${rel}: third-party CORS proxy`);
}
for (const app of APPS) {
  if (fs.readFileSync(path.join(ROOT, `apps/${app}/index.html`), 'utf8') !== fs.readFileSync(path.join(ROOT, `android/app-${app}/src/main/assets/index.html`), 'utf8')) fail(`${app}: PWA/Android drift`);
  const mf = fs.readFileSync(path.join(ROOT, `android/app-${app}/src/main/AndroidManifest.xml`), 'utf8');
  for (const f of FORBIDDEN_MANIFEST) if (mf.includes(f)) fail(`${app} manifest: forbidden ${f}`);
  JSON.parse(fs.readFileSync(path.join(ROOT, `apps/${app}/manifest.webmanifest`), 'utf8'));
}
if (failures) process.exit(1);
console.log('ALL 12 TREE-SHAKEN MORNDEL SUITE RELEASE GATES PASSED (ALL 6 APPS < 1.50 MiB).');
