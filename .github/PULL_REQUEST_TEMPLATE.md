## Type

<!-- one: new feat | refactor | fix | chore -->

- [ ] New feature / Refactor / Bug fix / Chore

## Summary

<!-- One short paragraph: what this PR does and why. Keep it concise; this is what appears in reports. -->

## Changelog

<!-- Human-readable, one verb-leading bullet per line. No implementation detail. For reporting. -->

- Added ...
- Refactored ...
- Fixed ...

## Migration / Env

<!-- Schema, env vars, or infra changes required. Write "None" if not applicable. -->

- [ ] Database migration / schema change
  - [ ] It is a new forward-only migration in `api/src/field_scanner/store/db.py`, and older app builds still sync
- [ ] New or renamed env vars (document in `.env.example`)
- [ ] Model bundle change (`models/rock-texture`): retrained, card and hashes regenerated, `docs/ml.md` updated
- [ ] Infra / config change
- [ ] None

Notes: ...

## Breaking Changes / Feature Impact

<!-- Behavior that changes for existing users/callers, or a new capability unlocked. Write "None" if not applicable. -->

- None

## Version

<!-- Every PR bumps the root package.json version: patch for fix/chore/docs, minor for feature/refactor, major for breaking. It is what /health serves on the API and what the app shows in Settings. -->

- [ ] Root `package.json` version bumped: `0.0.0` -> `0.0.0`

## Verification

- [ ] `npm run check` passes (Ruff, Biome, text rules, mypy, tsc)
- [ ] `npm run test` passes (pytest, Vitest)
- [ ] `npm run build` passes (wheels, Expo web export)
- [ ] Screenshots retaken with `npm run screenshots` if the UI changed

## Follow-up

<!-- Anything intentionally out of scope. Write "None" if not applicable. -->
