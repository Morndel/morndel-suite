#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const checkOnly = process.argv.includes('--check');
const t0 = performance.now();

const cfg = JSON.parse(fs.readFileSync('suite/suite-config.json', 'utf8'));
const coreHtml = fs.readFileSync(cfg.coreFile, 'utf8');
const suiteCss = fs.readFileSync('suite/suite-styles.css', 'utf8');
const suiteActs = fs.readFileSync('suite/suite-actions.js', 'utf8');
const runtimeTpl = fs.readFileSync('suite/suite-runtime-profile.js', 'utf8');

function replaceOnce(str, search, replacement, label) {
  const first = str.indexOf(search);
  if (first < 0 || str.indexOf(search, first + search.length) >= 0) {
    throw new Error(`Expected exactly 1 occurrence of ${label}`);
  }
  return str.slice(0, first) + replacement + str.slice(first + search.length);
}

function compileAppHtml(coreStr, app) {
  if (app.isFlagship) return Buffer.from(coreStr, 'utf8');

  const stEnd = coreStr.indexOf('</style>');
  const scStart = coreStr.indexOf('<script>');
  const scEnd = coreStr.lastIndexOf('</script>');
  let headAndCss = coreStr.slice(0, stEnd) + suiteCss + coreStr.slice(stEnd, scStart);
  let js = coreStr.slice(scStart + '<script>'.length, scEnd);
  const tail = coreStr.slice(scEnd);

  headAndCss = replaceOnce(headAndCss, '<title>MORNDEL</title>', `<title>${app.name}</title>`, 'title');
  headAndCss = headAndCss.replace(
    /<meta name="description" content="[^"]+">/,
    `<meta name="description" content="${app.name} — ${app.tagline}">`
  );
  headAndCss = replaceOnce(
    headAndCss,
    '<div class="brand-title" data-no-i18n="1">MORNDEL</div>',
    `<div class="brand-title" data-no-i18n="1">${app.name}</div>`,
    'brand-title'
  );
  headAndCss = replaceOnce(headAndCss, 'data-theme="obsidian" data-space="today"', `data-theme="obsidian" data-space="${app.defaultSpace}"`, 'data-space');

  const pfx = app.storagePrefix;
  const seams = [
    ["const MD_DISPLAY_BOOT_KEY='morndel_v14_display_boot_v1';", `const MD_DISPLAY_BOOT_KEY='${pfx}_v14_display_boot_v1';`],
    ["localStorage.getItem('morndel_v8')", `localStorage.getItem('${pfx}_v8')`],
    ["const STORAGE_KEY='morndel_v8';", `const STORAGE_KEY='${pfx}_v8';`],
    ["const LKG_KEY='morndel_v8_lkg';", `const LKG_KEY='${pfx}_v8_lkg';`],
    ["const AUTOBACKUP_KEY='morndel_v8_auto';", `const AUTOBACKUP_KEY='${pfx}_v8_auto';`],
    ["const CARTO_KEY='morndel_v8_carto';", `const CARTO_KEY='${pfx}_v8_carto';`],
    ["BroadcastChannel('morndel_v8_sync')", `BroadcastChannel('${pfx}_v8_sync')`],
    ["indexedDB.open('morndel_app_db',4)", `indexedDB.open('${pfx}_app_db',4)`],
    ["const DB_NAME = 'morndel_v15_vault_db';", `const DB_NAME = '${pfx}_v15_vault_db';`],
    ["const MD_VAULT_CACHE_NAME='morndel-user-vault-v1';", `const MD_VAULT_CACHE_NAME='${pfx}-user-vault-v1';`],
    ["const MD_OPFS_VAULT_NAME='morndel-local-vault.json';", `const MD_OPFS_VAULT_NAME='${pfx}-local-vault.json';`],
    ["const MD_MEDIA_CACHE_NAME='morndel-media-vault-v1';", `const MD_MEDIA_CACHE_NAME='${pfx}-media-vault-v1';`],
    ["const MD_AT_REST_META_KEY='morndel_v12_atrest_meta';", `const MD_AT_REST_META_KEY='${pfx}_v12_atrest_meta';`],
    ["const _V16_REC_WRAP_KEY='morndel_v16_recovery_wrap_v1';", `const _V16_REC_WRAP_KEY='${pfx}_v16_recovery_wrap_v1';`],
    ["const _V16_BIO_WRAP_KEY='morndel_v16_bio_wrap_v1';", `const _V16_BIO_WRAP_KEY='${pfx}_v16_bio_wrap_v1';`],
    ["const MD_SKETCH_IDB_KEY='morndel_sketch_canvas_live_v1';", `const MD_SKETCH_IDB_KEY='${pfx}_sketch_canvas_live_v1';`],
    ["const MD_DEVICE_SEEN_KEY='morndel_device_opened_v1';", `const MD_DEVICE_SEEN_KEY='${pfx}_device_opened_v1';`]
  ];
  for (const [oldS, newS] of seams) {
    js = replaceOnce(js, oldS, newS, `${app.id}:${oldS}`);
  }
  js = js.replaceAll("'morndel-sketch-live.txt'", `'${pfx}-sketch-live.txt'`);

  const actsAnchor = "d1117(event,_a){event.stopPropagation();navigateTo('games',{sub:_a[0]||'pong'});if(_a[0]==='pong')resetPongMatch(true);else if(_a[0]==='comet')resetCometArcade(true);}\n};";
  js = replaceOnce(js, actsAnchor, actsAnchor.slice(0, -3) + suiteActs + '\n};', `${app.id}:actsAnchor`);

  const bootAnchor = '\nbootMorndelApp();\ngetCompState();';
  const runtimeCfg = {
    id: app.id,
    name: app.name,
    icon: app.icon,
    packageId: app.packageId,
    storagePrefix: app.storagePrefix,
    defaultTab: app.defaultTab,
    defaultSub: app.defaultSub,
    allowedTabs: app.allowedTabs,
    allowedTodaySubs: app.allowedTodaySubs,
    showFocusTools: app.showFocusTools,
    showQuickAdd: app.showQuickAdd,
    showDateCalendarJump: app.showDateCalendarJump,
    navItems: app.navItems,
    isFlagship: false
  };
  const runtimeJs = runtimeTpl.replace('__MORNDEL_SUITE_CFG__', JSON.stringify(runtimeCfg));
  js = replaceOnce(js, bootAnchor, '\n' + runtimeJs + bootAnchor, `${app.id}:bootAnchor`);

  const newCsp = crypto.createHash('sha256').update(Buffer.from(js, 'utf8')).digest('base64');
  headAndCss = headAndCss.replace(/script-src 'self' 'sha256-[^']+'/, `script-src 'self' 'sha256-${newCsp}'`);

  return Buffer.from(headAndCss + '<script>' + js + tail, 'utf8');
}

for (const app of cfg.apps) {
  const outBuf = compileAppHtml(coreHtml, app);
  const targets = [
    `PWA-Suite-Package/apps/${app.id}/index.html`,
    `MORNDEL-Android-Studio-Project/app/src/${app.flavor}/assets/index.html`
  ];
  for (const rel of targets) {
    if (checkOnly) {
      if (!fs.existsSync(rel)) {
        console.error(`[FAIL] Missing suite target: ${rel}`);
        process.exit(1);
      }
      const existing = fs.readFileSync(rel);
      if (!existing.equals(outBuf)) {
        console.error(`[FAIL] Zero-drift mismatch on ${rel} (${existing.length} vs ${outBuf.length} bytes)`);
        process.exit(1);
      }
    } else {
      fs.mkdirSync(path.dirname(rel), { recursive: true });
      fs.writeFileSync(rel, outBuf);
    }
  }
}

const dt = (performance.now() - t0).toFixed(1);
console.log(checkOnly
  ? `[PASS] Zero-drift rebuild verified across all ${cfg.apps.length} apps (${cfg.apps.length * 2} HTML targets) in ${dt}ms`
  : `[BUILD] Compiled all ${cfg.apps.length} MORNDEL Suite apps (${cfg.apps.length * 2} HTML targets) in ${dt}ms`
);
