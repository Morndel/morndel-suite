## Summary
- Describe the change and which app(s) or core module(s) it affects.

## Zero-Drift Checklist
- [ ] Edited modular `src/` or `suite/` files only (no manual edits to compiled HTML targets)
- [ ] Ran `npm run release:suite` (`build:core` + `build:suite` + `verify:suite`)
- [ ] All 12 verification gates passed (`0` drift, strict SHA-256 CSP matched, Play-safe manifests clean)
