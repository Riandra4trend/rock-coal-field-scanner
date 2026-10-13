# Rock & Coal Field Scanner

Indicative field screening for coal and mineral sites in Indonesia. A geologist photographs a sample, scans its bag label, records GPS and, when a field kit or handheld XRF is at hand, its moisture, ash and volatile matter or a pXRF export. The phone keeps every capture in an offline queue and syncs it to a screening API, which returns a rock prediction set (never a single overconfident label), a calorific range on every trade basis with its interval, candidate ASTM D388 ranks and pXRF mineral flags. Lab results imported by sample ID close the chain of custody and recalibrate the site's estimates. It is a prototype on synthetic data; `docs/status.md` says what is and is not validated.

| Path | What | Stack |
| --- | --- | --- |
| `libs/scanner-core/` | Shared by training and serving: image preparation, texture features, rock classes, split conformal prediction, the out-of-distribution feature guard | Python 3.12, NumPy, Pillow |
| `ml/` | Procedural synthetic texture generator, classifier training, ONNX export, conformal calibration, evaluation report | Python 3.12, scikit-learn, skl2onnx, ONNX Runtime |
| `api/` | Screening API: sample sync, rock screening, coal quality engine, pXRF parsing and flags, chain of custody, lab import, site calibration, reconciliation and drift | Python 3.12, FastAPI, Pydantic, ONNX Runtime, SciPy, SQLite |
| `mobile/` | Field app: capture, on-phone screening, offline queue and sync, results, lab reconciliation, settings, English and Bahasa Indonesia; runs on Android, iOS and the web target | Expo, React Native, TypeScript, expo-sqlite, jpeg-js, Vitest, Biome |
| `models/rock-texture/` | The served model bundle: ONNX graph, model card with conformal thresholds, feature guard | ONNX, JSON |
| `fixtures/` | Synthetic demo photos and pXRF exports | JPEG, CSV |
| `docs/` | Architecture, coal quality method, ML, on-device screening, pXRF, API, design system, status, screenshots | Markdown |

## Read this before you write

| Before | Read |
| --- | --- |
| Any `.ts` or `.tsx`, including a one-line change | `C:/Users/riand/Project/AI/standard/.claude/skills/ts-conventions/SKILL.md`, the full ruleset, as adapted under "TypeScript rules" below |
| Coal quality maths: bases, units, GAR, GAD, NAR, Dulong, the site calibration, ASTM D388 rank | `docs/coal-quality.md`, then the module docstrings in `api/src/field_scanner/coal/` |
| The classifier, the synthetic data, conformal prediction sets | `docs/ml.md`; a feature change bumps `FEATURE_VERSION` and needs a retrain, because thresholds are only valid for the exact graph they were computed on |
| The on-phone classifier (`mobile/src/lib/vision/`) | `docs/on-device.md`; it is a port of `scanner_core`, so a change on one side needs the same change on the other, then `npm run ml:device` and `npm run ml:parity` |
| pXRF import, detection limits and flags | `docs/pxrf.md` |
| An endpoint, a request shape or an error code | `docs/api.md`, then `api/src/field_scanner/errors.py` and `api/src/field_scanner/messages.py` |
| Colours, type, spacing or a new component | `docs/design-system.md` and `mobile/src/theme/tokens.ts`; `mobile/src/theme/tokens.test.ts` must stay green |
| Running, testing or capturing screenshots | `README.md` |

## Commands

Every command runs from the repository root. `make help` lists the Makefile targets, and each target delegates to the npm script of the same purpose in the root `package.json`, so on Windows without `make` the npm script is the equivalent (`make check` is `npm run check`). Nothing shells into a package directory: npm runs with `--prefix mobile`, and Python runs through the uv workspace (`uv run ...`).

- `npm run setup` installs Python 3.12, the uv workspace and the mobile app
- `npm run check` runs Ruff, Biome, the repository text rules, mypy strict and the TypeScript check
- `npm run test` runs pytest (scanner core, ML, API) and Vitest (mobile, two workers); both pass offline with no Docker, GPU or key
- `npm run build` builds the Python wheels and the Expo web export
- `npm run ci` is what CI runs: check, every test suite and the build; run it before pushing
- `npm run ml:train` re-renders the synthetic splits (cached in `data/ml`), trains, exports and calibrates
- `npm run api:seed`, then `npm run api` and `npm run mobile:web` for the demo; `npm run screenshots` does all of it unattended

## Content must be true

This prototype will be shown to clients, so nothing in it may overstate what it does.

- The classifier was trained and calibrated on procedurally generated textures. Every surface that shows a prediction says so, and no document claims field accuracy
- Every person, site, lab, sample ID and value in fixtures, tests and the demo seed is synthetic and obviously fictional. Indonesian context is welcome (WIB, Rupiah, Indonesian names and places); a real company is never presented as a customer, partner or site
- A number in the documentation appears only if it was measured, with its conditions (for example "on the synthetic test set")
- Standards are cited by name and number only (ISO 1170, ISO 1928, ASTM D3180, ASTM D388); no text is copied from them
- "Indicative screening, not an assay" stays on every screen of the app

## TypeScript rules (from the standard)

- Components are `const X: FC<TProps> = (props): ReactElement =>`, props read as `props.x`, never destructured in the parameter list
- Arrow functions only; every function declares its return type
- No plain strings: user-facing copy lives in `mobile/src/messages/<feature>/message.ts` as `SCREAMING_SNAKE` `as const` objects, with the Bahasa Indonesia side in `message.id.ts` under the same keys; a new sentence goes into both. Domain keys, routes, storage keys and API paths live in `mobile/src/shared/`
- `T` prefix for types, `I` for interfaces, `E` for enums and error classes
- `ts-pattern` instead of `if`/`else` chains, `switch` and nested ternaries; `@mobily/ts-belt` (`A`, `D`, `S`) instead of native array and object methods
- Files stay under 200 lines; logic lives in hooks (`use-*.ts`) and plain modules, components render
- Native-only code sits in a `*.native.ts` twin of a web module (`lib/queue/create-store`, `lib/files/read-file`, `lib/storage/key-value`), so the web target degrades gracefully instead of crashing
- No comments in TypeScript; Biome formats and lints (`npm run lint:mobile`)
- Log through `mobile/src/lib/logger.ts`, never `console` directly

## Python rules

- Type hints everywhere (`mypy --strict` passes), Pydantic at every boundary, small modules, `ruff` clean
- No `print` in application code: log through the standard `logging` module with values in `extra=` fields; CLI entry points write their result to stdout explicitly
- User-facing copy lives in `api/src/field_scanner/messages.py`
- Expected failures are typed `AppError` subclasses (`api/src/field_scanner/errors.py`) mapped once at the HTTP boundary to `{"error": {"code", "message", "details", "request_id"}}`; a client never receives exception text, SQL or a stack trace
- Tests use pytest and Hypothesis, no network, no GPU; keep a test fast enough that the whole suite stays under a minute

## Logging

- One JSON object per line on stdout: `ts`, `level`, `service`, `version`, `env`, `logger`, `msg`, `request_id`, then the fields (`api/src/field_scanner/logs.py`; the app's `mobile/src/lib/logger.ts` writes the same shape with an `event` name)
- Every line written while a request runs carries its `request_id`, taken from a well-formed `X-Request-ID` or created, and echoed in the response header
- Never log a secret or personal data on purpose. Redaction masks secrets, sampler names, GPS positions and photo payloads, and scrubs e-mail addresses and phone numbers from text; it is a safety net, not a licence

## No em dashes or en dashes

Neither the em dash (U+2014) nor the en dash (U+2013) is used anywhere in this repository: not in documentation, code, comments, user-facing copy, tests, fixtures, commit messages or pull request text. Do not substitute a lookalike glyph either. Rewrite the sentence so ordinary punctuation carries the relationship: a comma, a colon, a semicolon, parentheses, or a full stop and a new sentence. A placeholder for an empty value is a plain hyphen (`NOT_SET = "-"`). `npm run lint:text` checks every text file.

## List items do not end with a full stop

A bullet or a numbered item carries no closing punctuation, even when it is a full sentence. An item made of several sentences keeps the full stops between them and drops only the last one. Paragraphs, table cells and headings are unaffected. `npm run lint:text` checks the Markdown files.

## Every change bumps the version

Bump `version` in the root `package.json` in the same commit as the change: patch for a fix, chore or docs change; minor for a feature or a behaviour-changing refactor; major for a breaking change. It is the single version of every component. The API reads it through `field_scanner.version` (the root `package.json`, else `APP_VERSION`, else `dev`), serves it at `GET /health` and writes it on every log line; the app reads it from `app.config.ts` and shows it in Settings. The `version` fields in the `pyproject.toml` files and `mobile/package.json` are not the product version.

## Pull requests and reviews

Fill the pull request template section by section, writing "None" rather than deleting a section. Reviews always cover Functional, Clean Code and Feature Suggestions, with a P0 to P3 severity on findings in the first two. Branch off `main`, keep the branch short-lived, and squash-merge once CI is green.

**Commits and pull requests carry no AI attribution.** Never add a `Co-Authored-By` trailer for an AI tool, a session line, a "Generated with" footer or any similar marker to a commit message or pull request description.

**Commits are authored by the account that owns the work.** Set `user.name` and `user.email` to the owner's own GitHub account before committing; a tooling or agent default identity is never left in place.

## Where these rules live

This file is the single source of truth for agent instructions and is vendor-neutral. `CLAUDE.md` is a one-line stub that imports it (`@AGENTS.md`). Edit this file, never the stub.
