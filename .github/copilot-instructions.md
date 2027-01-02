# MORNDEL Suite v36.5.0 — GitHub Coding Agent Instructions

## 1. Repository Architecture & Single Source of Truth
MORNDEL Suite compiles **7 full-parity apps** (`audio`, `plan`, `studio`, `games`, `money`, `reset`, and flagship `one`) deterministically across **15 HTML targets** (1 Core + 7 PWAs + 7 Android WebView assets) with zero drift.

- **Edit ONLY source files:**
  - `src/html/` (`head.html`, `body.html`, `tail.html`)
  - `src/css/` (`00-tokens-themes.css` → `03-audio-lounge-companion.css`)
  - `src/js/` (`00-boot-kernel.js` → `07-actions-boot.js`)
  - `suite/` (`suite-config.json`, `suite-actions.js`, `suite-runtime-profile.js`, `suite-styles.css`)
  - `PWA-Suite-Package/apps/*/sw.js`, `PWA-Suite-Package/apps/*/manifest.webmanifest`
  - `distribution/whatsnew/whatsnew-*` (Google Play release notes, <= 500 chars)
  - `MORNDEL-Android-Studio-Project/` (Kotlin/Gradle/Manifest/resources — never `assets/index.html`)
- **NEVER hand-edit compiled outputs:**
  - `core/MORNDEL-v36.4.0-Core.html` (current SHA-256: `5783278549709c4b9faec9776189e515214b597cb23edd63580fb2c65e937f10`)
  - `PWA-Suite-Package/apps/*/index.html`
  - `MORNDEL-Android-Studio-Project/app/src/*/assets/index.html`
- **Preserve static verification files** in the web publish root (`PWA-Suite-Package/`):
  - `PWA-Suite-Package/tmb-8cu5zy63hjkf.txt`
  - `PWA-Suite-Package/testmybuild.txt`
  - `PWA-Suite-Package/.well-known/tmb-8cu5zy63hjkf.txt`

## 2. Mandatory Deterministic Build & 12-Gate Verification Workflow
After every change to `src/` or `suite/`, run the full pipeline on Node 20+ (zero external npm dependencies):

1. `npm run build:core` — compiles `src/` → `core/MORNDEL-v36.4.0-Core.html` with a freshly computed inline `<script>` SHA-256 CSP digest.
2. Update `coreSha256` in `suite/suite-config.json` (and sync the SHA-256 reference in `README.md` and `.github/workflows/build-suite-apks.yml`) to the exact lowercase hex SHA-256 of `core/MORNDEL-v36.4.0-Core.html`.
3. `npm run build:suite` — compiles all 7 PWA `index.html` and 7 Android `assets/index.html` targets with per-app storage isolation, suite actions, and recomputed SHA-256 CSP hashes.
4. `npm run verify:suite` — **must exit `0`** across all 12 zero-drift gates (Core SHA-256, deterministic rebuild, PWA↔Android byte parity, CSP match, V8 script parse, CSS brace balance & cascade, `__MD_ACTIONS` completeness, storage/cache uniqueness, hygiene, Play-safe manifests, API 36 Gradle check).

### Critical Build Seams (Do Not Break)
- **`scripts/build-suite.mjs` `actsAnchor`:** Keep `d1117(...)` as the final entry before `\n};` in `const __MD_ACTIONS={...}` inside `src/js/07-actions-boot.js`. Insert any new core action **before `d1117`** (or reuse an unused slot).
- **`scripts/build-suite.mjs` `bootAnchor`:** Preserve `\nbootMorndelApp();\ngetCompState();` at the end of `src/js/07-actions-boot.js`.
- **Storage isolation seams:** Do not rename the 17 `morndel_*` storage/DB/cache key declarations replaced by `scripts/build-suite.mjs`.
- **Gradle Gate 11 seam:** Keep literal `compileSdk = 36`, `targetSdk = 36`, `minSdk = 26`, `versionCode = 69`, and `versionName = "36.5.0"` lines in `MORNDEL-Android-Studio-Project/app/build.gradle.kts` synced with `suite/suite-config.json`.

## 3. Strict SHA-256 CSP & Delegated Event Bus Rules
- **Zero `'unsafe-inline'` scripts** and **zero inline DOM event handlers** (`onclick=`, `onchange=`, `oninput=`, `onsubmit=`). Keep `blob:` in `script-src` and `worker-src` for Web Workers and AudioWorklet DSP.
- All UI events MUST route through `__MD_ACTIONS` in `src/js/07-actions-boot.js` using **event-matched argument prefixes**:
  - `data-action="..."` → `data-a0`, `data-a1`, ...
  - `data-on-change="..."` → `data-ch0`, `data-ch1`, ... (never `data-a0`)
  - `data-on-input="..."` → `data-in0`, `data-in1`, ... (never `data-a0`)
  - `data-on-submit="..."` → `data-su0`, `data-su1`, ...
  - `data-on-pointerdown="..."` → `data-pd0`, `data-pd1`, ...
- Every referenced `d<N>` or `act_*` attribute in HTML/JS templates MUST exist in `__MD_ACTIONS` (Gate 6 fails on any missing action).

## 4. Consumer-Grade UI, Minimalist Layout & Hygiene Invariants
- **One control module type per view:** Never duplicate transport bars, search inputs, tuning banners, or stacked prompt/cue strips on the same screen.
  - Keep `#topNowPlayingBar` hidden (`.top-np-bar[hidden]{display:none}` + `hasInlineNowPlayingControls()`) whenever an inline Radio Deck is visible on the Audio tab.
  - Keep `#rbSearchInp` as the single unified filter + search control on Radio.
  - Render at most **one** contextual cue strip inside `renderV20CockpitHeroHtml()`.
  - Keep `.fm-tuner-deck` collapsible (`state.audio.fmTunerOpen`, defaulting collapsed) with all 5 `.fm-tuner-btns` on one non-wrapping mobile row.
- **Zero developer elements in consumer UI:** Never expose internal telemetry, boot timings, CSS byte metrics, `Prompt API`, `Offline NLP`, `PRF Active`, `Self-Test`, `LUFS`/`dBTP`/`DR`, `WebRTC`, `AES-256-GCM` toasts, `rev #`, or raw SHA-256/CSP hashes in end-user screens or PWA storefront pages.
- **CSS & JS hygiene:**
  - `0` occurrences of `!important` in any CSS file.
  - Preserve responsive `.mobile-bar` cascade order: base `.mobile-bar{...}` MUST precede `@media (max-width:980px){...}`.
  - `0` plaintext `http://` URLs; `0` third-party CORS proxies (`corsproxy.io`, `api.allorigins.win`); `0` `window.alert`/`confirm`/`prompt`.
  - Use canonical `freq: 'one_off'` (never `'oneoff'`) for one-off cashflow items.
  - Keep scroll retention anchored to `#workspaceHost` / `.v7-main` (never `#mainContent`).
- **Audio & i18n invariants:**
  - Broadcast all station/track/tuner changes through `syncAllAudioWindows()`.
  - Wire live audio DSP updates through `ensureAudio()` + `syncAudioDspChain()`.
  - Route WAV/MIDI exports through `_v30TriggerBlobDownload()` so Android WebView (`content://` / `appassets`) exports work cleanly.
  - Keep `MORNDEL_I18N_LOCK` (`src/js/05-i18n-accessibility.js`) active so canonical station names and `DAB`/`DAB+` badges are never mangled by browser or internal translation.
- **Zero trademark/legacy brand leaks:** Product name is `MORNDEL` (timer tool: `⏱ Timer`). Zero occurrences of legacy names in `<head>`, `<style>`, `<body>`, visible UI strings, exports, PWA files, or Android manifests/Kotlin.

## 5. Android 16 (API 36), Google Play Safety & Production AAB CI/CD
- Package targets: `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36` (`uk.morndel.app` and flavor IDs `uk.morndel.{audio,plan,studio,games,money,reset}`).
- **Banned manifest tokens (Gate 9 fails if present):** Never add `USE_FULL_SCREEN_INTENT`, `USE_EXACT_ALARM`, `showWhenLocked`, or `turnScreenOn` to any `AndroidManifest.xml`.
- **Edge-to-Edge Layout (`MainActivity.kt`):** Keep WebView boxed inside the physical 3×3 native edge spacer views (`topBarSpacer`, `leftEdgeSpacer`, `rightEdgeSpacer`, `bottomBarSpacer`) driven by `WindowInsetsCompat` rather than applying padding directly to `WebView` alone.
- **Play-Safe Stoppable Alarms (`AlarmClockScheduler.kt`, `AlarmReceiver.kt`, `AlarmRingService.kt`):**
  - Keep `setOngoing(false)`, `setAutoCancel(true)`, swipe-to-silence (`setDeleteIntent`), Volume-key silence, 60-second auto-silence failsafe, and `FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK`.
  - Never call `context.startService()` from `AlarmReceiver` for Dismiss/Snooze.
  - Use triple-quoted raw Kotlin strings for regexes (e.g. `Regex("""\s*\(Snoozed\)$""")`).
- **Google Play Production AAB Releases (`.github/workflows/publish-google-play-aab.yml` & `.github/workflows/build-suite-apks.yml`):**
  - Uploads release-signed `.aab` + R8 `mapping.txt` + `distribution/whatsnew/` release notes via `r0adkll/upload-google-play@v1.1.5`.
  - Requires GitHub Secrets: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`, and `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.
  - Never allow unsigned or debug-signed AABs to upload to Google Play; both workflows enforce a fail-fast signing guard before running Gradle.
  - Supports optional `PLAY_VERSION_CODE` override in CI without breaking Gate 11.

## 6. Pull Request & Commit Expectations
- Keep diffs tightly scoped to the requested module(s) and rebuild all 15 HTML targets cleanly in the same commit.
- Never commit untracked scratch artifacts, debug logs, keystores, service account JSONs, or partial builds where `PWA-Suite-Package` and `MORNDEL-Android-Studio-Project` drift out of sync.
- Confirm `npm run verify:suite` passes before opening or updating a PR.
