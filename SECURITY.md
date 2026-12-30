# Security & Privacy Policy

## Architecture Guarantees
MORNDEL Suite is designed **100% local-first** with zero user accounts, zero tracking servers, and zero ad SDKs:
- **Strict Hash-Locked CSP:** Every compiled HTML bundle enforces `default-src 'self'`, `object-src 'none'`, zero `'unsafe-inline'` scripts, zero inline DOM event handlers, and an exact SHA-256 `script-src` digest verified in CI.
- **At-Rest Encryption:** Optional vault locking encrypts local state on-device using AES-256-GCM with Passkey/Biometric or 24-character Recovery Key unlock.
- **Isolated Namespaces:** Each standalone app (`audio`, `plan`, `studio`, `games`, `money`, `reset`, `one`) uses isolated `localStorage`, IndexedDB, OPFS, media caches, and Service Worker cache prefixes.
- **Android 16 (API 36) Play-Safe Packaging:** Least-privilege manifests per flavor; zero `USE_FULL_SCREEN_INTENT` or `USE_EXACT_ALARM` permissions.

## Reporting a Vulnerability
Please report security issues privately via **GitHub Security Advisories** (**Security → Advisories → Report a vulnerability**) rather than opening a public issue. Include steps to reproduce and the affected app flavor (`audio`, `plan`, `studio`, `games`, `money`, `reset`, or `one`).
