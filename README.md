# MORNDEL Suite v36.5.0 — 6 Full-Parity Apps + Flagship (Zero-Drift HTML, PWA & Android 16 API 36)

Six purpose-built standalone apps (**Audio, Plan, Studio, Games, Money, Reset**) plus the unified **MORNDEL One** flagship, all compiled deterministically from the locked `core/MORNDEL-v36.4.0-Core.html` engine (`SHA-256 2ee758f0fba6acedfbb92b89734e509360ca6b31e24f4d9c0d32cb3439ef122d`) with **100% engine/codec/feature parity** and **app-specific Pro ergonomic upgrades**.

## Suite Products

| App | Package ID | Primary Rail Modules | Exclusive Pro Orientation Bar Upgrades |
|---|---|---|---|
| **MORNDEL Audio** | `uk.morndel.audio` | Radio · AV Detox · Search · Music · AI Studio · Sound EQ · Comms | 1-Tap Full-Screen Audio Deck (`⛶ Deck`), Studio Jam Pad (`🥁 Jam Pad`), Full-Screen AI DAW (`🎹 Full DAW`), `⚡ Suite` Switcher |
| **MORNDEL Plan** | `uk.morndel.plan` | Focus (ON/OFF) · Plan · Calendar · Alarms · Habits | 1-Tap Full-Screen 9^9 Planner (`⛶ Planner`), Full-Screen Calendar (`📅 Full Cal`), Deep Focus (`Alt+P`), Timer, `⚡ Suite` |
| **MORNDEL Studio** | `uk.morndel.studio` | Notes · Ideas · Draw | Live Note Counter, 1-Tap `+ Note`, 1-Tap Export All Notes & Ideas as Markdown (`📦 Export .md`), `⚡ Suite` |
| **MORNDEL Games** | `uk.morndel.games` | AV Lounge · 2048 · Lights · Echo · Sudoku · Pong · Comet | Live XP & Rank Badge, 1-Tap Full-Screen Arcade (`⛶ Arcade`), Quiet Night Toggle (`🌙 Night`), `⚡ Suite` |
| **MORNDEL Money** | `uk.morndel.money` | Daily Money · Debt · Pardner · Rates · Savings · Budget | Live Health & 90-Day Trough Pill, 1-Tap Bank CSV/OFX Import (`📥 CSV/OFX`), 1-Tap Privacy Blur (`👁 Blur`), `⚡ Suite` |
| **MORNDEL Reset** | `uk.morndel.reset` | Body · Check-In · Relax | 1-Tap 60s Somatic Breath Regulator (`🫁 Breathe`), Full-Screen Relax Room (`🌌 Relax Room`), Quiet Night (`🌙 Night`), `⚡ Suite` |
| **MORNDEL One** | `uk.morndel.app` | Complete v36.4.0 SuperApp verbatim | Unified Flagship All-in-One Bundle |

## Build & Verify Commands (Node 20+, Zero Dependencies)

```bash
npm run build:core    # Rebuilds core/MORNDEL-v36.4.0-Core.html from modular src/
npm run build:suite   # Compiles all 7 PWAs + all 7 Android flavor assets/index.html
npm run verify:suite  # Runs 12-gate zero-drift, CSP, V8 syntax, CSS, actions & Play-safety checks
npm run release:suite # Full end-to-end compile + 12-gate verification
```
