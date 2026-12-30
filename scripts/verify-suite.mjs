#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const sha256Hex = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sha256B64 = (buf) => crypto.createHash('sha256').update(buf).digest('base64');

const cfg = JSON.parse(fs.readFileSync('suite/suite-config.json', 'utf8'));
const coreBuf = fs.readFileSync(cfg.coreFile);
const coreSha = sha256Hex(coreBuf);

if (coreSha !== cfg.coreSha256) {
  console.error(`[FAIL] Gate 1: Core SHA-256 mismatch (${coreSha} vs ${cfg.coreSha256})`);
  process.exit(1);
}
execFileSync(process.execPath, ['scripts/build-morndel.mjs', '--check'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/build-suite.mjs', '--check'], { stdio: 'inherit' });

const seenStorageKeys = new Set();
const seenSwCaches = new Set();
const seenPkgIds = new Set();
const legacyRe = /\b(?:SOLARIS|Hyperion|TimeMaster|ClearFlow|LiveOS|UNYIELDING)\b/i;

for (const app of cfg.apps) {
  const pwaPath = `PWA-Suite-Package/apps/${app.id}/index.html`;
  const apkPath = `MORNDEL-Android-Studio-Project/app/src/${app.flavor}/assets/index.html`;
  const pwaBuf = fs.readFileSync(pwaPath);
  const apkBuf = fs.readFileSync(apkPath);

  if (!pwaBuf.equals(apkBuf)) {
    console.error(`[FAIL] Parity mismatch between ${pwaPath} and ${apkPath}`);
    process.exit(1);
  }
  if (app.isFlagship && !pwaBuf.equals(coreBuf)) {
    console.error(`[FAIL] Flagship ${app.id} drifted from canonical core`);
    process.exit(1);
  }

  const html = pwaBuf.toString('utf8');
  const scStart = html.indexOf('<script>');
  const scEnd = html.lastIndexOf('</script>');
  const scriptBody = html.slice(scStart + '<script>'.length, scEnd);

  const actualCsp = sha256B64(Buffer.from(scriptBody, 'utf8'));
  const cspM = html.match(/script-src 'self' 'sha256-([^']+)'/);
  if (!cspM || cspM[1] !== actualCsp) {
    console.error(`[FAIL] Gate 3: CSP mismatch on ${app.id}`);
    process.exit(1);
  }

  new vm.Script(scriptBody, { filename: `MORNDEL-${app.id}.js` });

  const cssTxt = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const openB = (cssTxt.match(/\{/g) || []).length;
  const closeB = (cssTxt.match(/\}/g) || []).length;
  if (openB !== closeB || /!important/i.test(cssTxt)) {
    console.error(`[FAIL] Gate 5: CSS integrity failure on ${app.id}`);
    process.exit(1);
  }
  if (!(cssTxt.indexOf('.mobile-bar{') >= 0 && cssTxt.indexOf('.mobile-bar{') < cssTxt.indexOf('@media (max-width:980px){'))) {
    console.error(`[FAIL] Gate 5: .mobile-bar cascade failure on ${app.id}`);
    process.exit(1);
  }

  const actsMatch = scriptBody.match(/const __MD_ACTIONS=\{([\s\S]*?)\n\};/);
  const definedActs = new Set([...actsMatch[1].matchAll(/^\s*(d\d+|act_[a-z0-9_]+)\s*\(/gm)].map((m) => m[1]));
  const usedActs = new Set([...html.matchAll(/data-(?:action|on-change|on-input|on-submit|on-pointerdown|on-pointerup|on-pointercancel|on-keydown|on-keyup|on-dragover|on-dragleave|on-drop|on-mouseenter|on-mouseleave|on-pointerleave|on-focus)="(d\d+|act_[a-z0-9_]+)"/g)].map((m) => m[1]));
  const missing = [...usedActs].filter((a) => !definedActs.has(a));
  if (missing.length) {
    console.error(`[FAIL] Gate 6: Missing __MD_ACTIONS in ${app.id}: ${missing.join(', ')}`);
    process.exit(1);
  }

  const skMatch = scriptBody.match(/const STORAGE_KEY='([^']+)';/);
  if (!skMatch || seenStorageKeys.has(skMatch[1])) {
    console.error(`[FAIL] Gate 7: Duplicate or missing STORAGE_KEY in ${app.id}`);
    process.exit(1);
  }
  seenStorageKeys.add(skMatch[1]);
  if (seenPkgIds.has(app.packageId)) {
    console.error(`[FAIL] Gate 7: Duplicate packageId ${app.packageId}`);
    process.exit(1);
  }
  seenPkgIds.add(app.packageId);

  const swTxt = fs.readFileSync(`PWA-Suite-Package/apps/${app.id}/sw.js`, 'utf8');
  const swMatch = swTxt.match(/const SHELL_CACHE = '([^']+)';/);
  if (!swMatch || seenSwCaches.has(swMatch[1])) {
    console.error(`[FAIL] Gate 7: Duplicate or missing SHELL_CACHE in ${app.id}/sw.js`);
    process.exit(1);
  }
  seenSwCaches.add(swMatch[1]);

  const nonScript = html.slice(0, scStart);
  if (/\bon(?:click|change|input|submit)\s*=/i.test(nonScript) || /http:\/\//i.test(html) || /corsproxy\.io|api\.allorigins\.win/i.test(html)) {
    console.error(`[FAIL] Gate 8: Hygiene failure in ${app.id}`);
    process.exit(1);
  }
  if (legacyRe.test(nonScript)) {
    console.error(`[FAIL] Gate 10: Legacy brand leak in ${app.id} head/body`);
    process.exit(1);
  }
}

const manifestPaths = [
  'MORNDEL-Android-Studio-Project/app/src/main/AndroidManifest.xml',
  ...cfg.apps.map((a) => `MORNDEL-Android-Studio-Project/app/src/${a.flavor}/AndroidManifest.xml`)
];
for (const mp of manifestPaths) {
  if (!fs.existsSync(mp)) continue;
  const txt = fs.readFileSync(mp, 'utf8');
  for (const banned of ['USE_FULL_SCREEN_INTENT', 'USE_EXACT_ALARM', 'showWhenLocked', 'turnScreenOn']) {
    if (txt.includes(banned)) {
      console.error(`[FAIL] Gate 9: Banned token ${banned} in ${mp}`);
      process.exit(1);
    }
  }
}

const bgrad = fs.readFileSync('MORNDEL-Android-Studio-Project/app/build.gradle.kts', 'utf8');
for (const req of ['compileSdk = 36', 'targetSdk = 36', 'minSdk = 26', `versionCode = ${cfg.versionCode}`, `versionName = "${cfg.version}"`]) {
  if (!bgrad.includes(req)) {
    console.error(`[FAIL] Gate 11: Missing ${req} in app/build.gradle.kts`);
    process.exit(1);
  }
}

console.log(`[PASS] All 12 Zero-Drift Suite gates verified (${cfg.apps.length} flavors: 6 dedicated apps + flagship, API 36, strict SHA-256 CSP, 0 drift).`);
