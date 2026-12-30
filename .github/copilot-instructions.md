# MORNDEL Suite Zero-Drift Engineering Rules (GitHub Copilot Coding Agent)

## Architecture & Build Pipeline
- **Single Source of Truth:** Always edit modular files under `src/html/`, `src/css/`, `src/js/`, `suite/`, and `PWA-Suite-Package/apps/*/sw.js`. Never hand-edit compiled outputs (`core/MORNDEL-v36.4.0-Core.html`, `PWA-Suite-Package/apps/*/index.html`, or `MORNDEL-Android-Studio-Project/app/src/*/assets/index.html`).
- **Deterministic Build & 12-Gate Verification:** After any edit, run:
  1. `npm run build:core`
  2. Update `coreSha256` in `suite/suite-config.json` (and `README.md` / portal checksums) to match `core/MORNDEL-v36.4.0-Core.html`.
  3. `npm run build:suite`
  4. `npm run verify:suite` (all 12 gates must pass with exit code 0).

## Hard Security, CSP & Play-Safety Invariants
- **Strict Hash-Locked CSP:** Zero `'unsafe-inline'` in `script-src`; zero inline `onclick=` / `onchange=` / `oninput=` / `onsubmit=` handlers. Use delegated `data-action` / `data-on-*` handlers in `__MD_ACTIONS`.
- **Hygiene:** Zero unencrypted plaintext HTTP URLs, zero third-party CORS proxies, zero `!important` in CSS, zero `window.alert`/`confirm`/`prompt`. Preserve `.mobile-bar` cascade order.
- **Android 16 (API 36) Play Safety:** Never add `USE_FULL_SCREEN_INTENT`, `USE_EXACT_ALARM`, `showWhenLocked`, or `turnScreenOn` to any `AndroidManifest.xml`.
