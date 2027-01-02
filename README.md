# MORNDEL Suite v36.5.0

**100% Local-First, Offline-Capable Web Apps (PWAs) & Universal Android 16 (API 36) APKs** — zero accounts, zero trackers, zero ads, strict hash-locked SHA-256 CSP, and AES-256-GCM vault portability across all 7 apps.

Every standalone app (**Audio, Plan, Studio, Games, Money, Reset**) plus the unified **MORNDEL One** flagship compiles deterministically with **zero drift** from the modular `src/` pipeline and canonical `core/MORNDEL-v36.4.0-Core.html` (`SHA-256 5783278549709c4b9faec9776189e515214b597cb23edd63580fb2c65e937f10`).

## Live Apps & Android 16 APKs

Once published on GitHub Pages (`https://<YOUR_USERNAME>.github.io/<YOUR_REPO>/`), users can launch any app instantly in their browser, install it as an offline PWA, or download signed universal Android APKs (Android 8.0–16 / API 26–36) from **Releases**.

| App | Android Package | Highlights | Web App Path |
|---|---|---|---|
| **🎧 MORNDEL Audio** | `uk.morndel.audio` | Global FM/DAB Radio, Live Track Grabber, Offline AI Song Maker + WAV Bounce, Sample Slicer, Studio Jam Pad, 10-Band AudioWorklet EQ, AV Detox & Comms | `apps/audio/` |
| **🧠 MORNDEL Plan** | `uk.morndel.plan` | Focus Mode ON/OFF Cockpit, 9^9 Recursive Working Memory Planner, Forward-Floor Calendar, 28-Tone Stoppable Alarms + `.ics`, Habits & Timer | `apps/plan/` |
| **🎨 MORNDEL Studio** | `uk.morndel.studio` | Encrypted Local Notepad, Drag-Drop Spatial Media Mind-Maps (Images, PDFs, Audio, Video), Clean-Canvas Sketchpad & Markdown Export | `apps/studio/` |
| **🎮 MORNDEL Games** | `uk.morndel.games` | 22-Activity AV Detox Lounge + 6 Offline Games (2048, Lights, Echo, Sudoku, Swept-Physics Pong Pro, Comet Drift), WebGL2 Optics & Quiet Night Mode | `apps/games/` |
| **💷 MORNDEL Money** | `uk.morndel.money` | Cashflow Ledger, 90-Day Cash-Trough Radar, Bank CSV/OFX/QIF Import, Debt Shield, Pardner Savings, FX Rates & Privacy Blur | `apps/money/` |
| **🌿 MORNDEL Reset** | `uk.morndel.reset` | 8-Zone Somatic Body Map, Guided Breath Pacer, Emotional Check-In, Trusted Circle E2E Co-Breathing & Relax Room | `apps/reset/` |
| **⚡ MORNDEL One** | `uk.morndel.app` | Complete All-in-One Flagship SuperApp with Unified Encrypted Vault | `apps/one/` |

## Launch Your Public App on GitHub (3 Steps)

1. **Create a Public Repository** on GitHub and push the root contents of this package to **`main`**.
2. **Enable GitHub Pages & Release Permissions:**
   - **Settings → Pages → Build and deployment → Source:** select **GitHub Actions** (publishes the public Suite Portal + all 7 installable PWAs automatically on every push to `main`).
   - **Settings → Actions → General → Workflow permissions:** select **Read and write permissions** → **Save**.
   - *(For Google Play Production AAB signing & automated uploads)* Add `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`, `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, and optional `ASSETLINKS_SHA256` under **Settings → Secrets and variables → Actions** (or the `google-play-production` Environment).
   - **Automated Google Play Production AAB Updates:** Run **Actions → Publish MORNDEL AABs to Google Play Production → Run workflow** to build, verify, and upload signed `.aab` bundles (plus R8 `mapping.txt` and `distribution/whatsnew/` notes) directly to `production`, `internal`, `alpha`, or `beta` for a single app (`one`, `audio`, `plan`, `studio`, `games`, `money`, `reset`) or `all` 7 apps, with optional staged rollout (`inProgress` + `user_fraction`) and optional `version_code_override`.
3. **Publish Public Android APKs:**
   - Go to **Actions → Build & Publish MORNDEL Suite v36.5.0 → Run workflow** (keep `publish_github_release: true` and set tag `v36.5.0-suite`), or push a tag (`git tag v36.5.0-suite && git push origin v36.5.0-suite`).
   - All 7 universal APKs, 7 Google Play `.aab` bundles, 7 standalone HTMLs, and `SHA256SUMS.txt` publish automatically to **Releases**, and the live GitHub Pages `/download/` page wires itself to your repository's `releases/latest/download/` links automatically.

## Local Build & 12-Gate Verification (Node 20+, Zero Dependencies)

```bash
npm run build:core    # Rebuilds core/MORNDEL-v36.4.0-Core.html from modular src/
npm run build:suite   # Compiles all 7 PWAs + all 7 Android flavor assets/index.html
npm run verify:suite  # Runs 12-gate zero-drift, CSP, V8 syntax, CSS, actions & Play-safety checks
npm run release:suite # Full end-to-end compile + 12-gate verification
```

## Privacy & License
- **Privacy:** 100% on-device storage with zero telemetry. See `PWA-Suite-Package/privacy/index.html` and `SECURITY.md`.
- **License:** MIT (`LICENSE`).
