# Status

Version 0.1.0, prototype. Everything below runs on synthetic data: procedurally generated rock textures, a simulated coal seam with simulated field kit and lab readings, invented pXRF shots and assays, and fictional sites and people. Nothing has been connected to a real site, instrument, laboratory or user.

## Implemented

- Field app (Expo, React Native, TypeScript) for Android, iOS and the web export: capture with photo from camera or library, sample ID typed or scanned from a QR code or barcode, GPS with accuracy, optional field values with on-device validation (ranges, decimal comma, fixed carbon by difference or measured and closure-checked), optional pXRF CSV with a preview; an offline queue (SQLite through expo-sqlite on the phone, browser storage on the web) with sync status, ordered sync, back-off, refusal handling, recovery after an interrupted sync and a reported full store; sample list with filters; result screen with the prediction set, model scores, calorific range on every basis with the field values behind it, ASTM D388 candidates, pXRF flags, lab comparison and chain of custody; send to lab; lab reconciliation with drift, residual chart, calibration versions and field bias; settings with server health; loading, empty and error states; layouts from 390 px phones to 1440 px desktops (`mobile/src/`)
- On-phone screening: the rock classifier, its conformal thresholds and its feature guard run offline in TypeScript as soon as a photo is chosen, and the queued capture keeps the result until the server screens the photo again (`mobile/src/lib/vision/`, `docs/on-device.md`)
- English and Bahasa Indonesia for the app's own copy, switchable in Settings, with Indonesian number and date formats (`mobile/src/lib/i18n/`, `mobile/src/messages/*/message.id.ts`)
- Screening API (FastAPI): idempotent sample sync with conflict detection, photo screening that reports when no class passes its threshold, photo storage by hash, dispatch, lab CSV import with per-row issues, versioned site calibrations, reconciliation and drift, stateless calculators for screening, estimates, basis conversion, rank and pXRF parsing; JSON logs with redaction and request IDs; one error envelope (`api/src/field_scanner/`)
- Coal engine: ISO 1170 and ASTM D3180 basis conversions, kcal/kg, MJ/kg, J/g and Btu/lb, GAR, GAD and NAR (ISO 1928 net value at constant pressure), Dulong cross-check, proximate closure, least-squares site calibration with Student-t prediction intervals and pit-block holdout, ASTM D388 rank with Parr formulas over the whole interval (`api/src/field_scanner/coal/`)
- pXRF: generic CSV parser (comma, semicolon with decimal comma, tab; censored values with their limits; units to ppm), flags with error bounds and detection limits, arsenic and lead overlap, recommendations, site thresholds from a validated JSON file (`api/src/field_scanner/xrf/`)
- ML: procedural texture generator for eight classes with surface conditions and phone camera simulation, 54 texture features with a portable recipe, logistic regression exported to ONNX, class-conditional split conformal thresholds, Mahalanobis feature guard, evaluation report and model card with pinned hashes, the device bundle export and the parity fixture (`ml/`, `libs/scanner-core/`)
- Demo: a seeded story through the real services (`npm run api:seed`): a coal site builds its calibration over three lab batches, mines into a richer seam that trips the drift check, a mineral prospect adds quartz vein and laterite samples with pXRF shots and assays, and the batch still at the lab is written out for importing by hand
- Tooling: Makefile and npm scripts, Ruff, mypy strict, Biome, a repository text checker, Dockerfile and compose file, a CI workflow, screenshot automation with Playwright

## Tested, and how

| Area | Tests | What they check |
| --- | --- | --- |
| Bases and units | 9 in `api/tests/coal/test_bases_and_units.py` | Round trip of every pair of bases over random moistures and ashes (Hypothesis), the ISO 1170 air-dried to dry, ash-free expression, a GAR and GAD worked example, missing and out-of-range inputs, unit constants and round trips |
| Formulas | 11 in `api/tests/coal/test_formulas.py` | Dulong on pure carbon and a bituminous example, hydrogen bound to oxygen, impossible analyses; the ISO 1928 net value worked example and its as-received kcal/kg form (Hypothesis); fixed carbon by difference and closure |
| Rank | 30 in `api/tests/coal/test_rank.py` | Parr worked examples, every ASTM D388 fixed carbon and calorific boundary on both sides, agglomerating cases, ranking across an interval |
| Calibration | 7 in `api/tests/coal/test_calibration.py` | Exact recovery of noiseless coefficients, the textbook single-predictor interval, wider intervals away from the data, 90 per cent intervals covering 86 to 94 per cent over 600 simulated fits, rejection of too few or collinear pairs, pit-block holdout, JSON round trip |
| Estimator | 8 in `api/tests/coal/test_estimator.py` | Every basis in order, NAR from hydrogen history, rank with equilibrium moisture, honest output without hydrogen, equilibrium moisture or calibration, Dulong with an ultimate analysis, GAR interval coverage near its level across calibrations, and the converted dry, ash-free alternative under-covering |
| pXRF | 13 in `api/tests/test_xrf.py` | Comma and semicolon files, decimal commas, inline limits, censored values kept censored, bad rows reported with good rows kept, wrong sample IDs, flag levels with errors and limits, the lead overlap note, inconclusive gold, site threshold overrides and refusal of bad threshold files |
| API | 24 in `api/tests/test_*_api.py` and `test_platform.py` | Health and version, sync with screening and custody, idempotent replay and label conflict, the error envelope with request IDs, unreadable photos, pXRF upload, list, detail, dispatch, not found, internal errors that never leak their text, lab import building a calibration that new samples use, row-by-row lab validation, dispatch refused after assay, reconciliation and sites, site thresholds from settings, a photo no class passes, log redaction, bundle tamper refusal, the binomial tail, the seeded drift story and its pending lab batch |
| Scanner core | 26 in `libs/scanner-core/tests/` | Conformal quantile ranks, coverage on exchangeable synthetic classifiers in both modes (60 repetitions), per-class coverage, classes always included without enough calibration rows, empty sets, set ordering and fallback; feature vector shape, the portable luma, GLCM against the classic worked example, LBP and HSV cases; guard threshold, distances and JSON round trip; image decoding and preparation |
| ML | 24 in `ml/tests/` | Every recipe paints a valid image, seeds reproduce images exactly, surface and camera ranges, ONNX against scikit-learn probabilities, split determinism across worker counts, the shipped bundle's hashes, recipe and class order, the guard on non-rock and rock photos, coverage of the shipped thresholds on 120 fresh synthetic photos, the device bundle against ONNX Runtime and the committed exports |
| Mobile | 69 in `mobile/src/**/*.test.ts` | Queue: enqueue, duplicate IDs, back-off and its cap, refusals, ordering, counts, recovery; sync against a fake API; the SQLite store's real SQL executed by sql.js; the API client's error mapping, request IDs and timeouts; measurement validation including measured fixed carbon; sample ID normalisation; pXRF preview; formatting; sample row merging and filters; coal view rows; chart geometry; token contrast pairs; logger redaction; the language switch and Indonesian formats; on-device box resize, features, classifier and sets against the Python fixture, and agreement with the server on the 40 demo photos |

Latest local run on 14 October 2026: 152 Python tests passed in under 40 s (`npm run test:py`) and 69 mobile tests passed (`npm run test:mobile`); Ruff, Biome, the text rules, mypy strict and TypeScript (app and tests) were clean (`npm run check`); the Python wheels and the Expo web export built (`npm run build`); `docker compose config` validated the compose file. The screenshots in `docs/screenshots/` were captured from the running API and web export by `npm run screenshots`.

## Results on synthetic data

| Measure | Result | Conditions |
| --- | --- | --- |
| Rock classifier top-1 accuracy | 91.8% | Synthetic test set, 1,200 photos, field camera profile |
| Prediction set coverage at a 90% target | 93.6%, 1.05 classes per set | Same set, class-conditional thresholds |
| Coverage on fresh photos | 91.7%, 1.07 classes per set | 120 photos from an unused seed, shipped thresholds |
| Coverage under a harsher camera | 63.9% | Shifted synthetic set (darker, blurrier, heavier JPEG); expected to fail, since the guarantee needs photos like the calibration photos |
| Phone against server | 38 of 40 identical prediction sets | The 40 demo photos, jpeg-js decode and TypeScript pipeline against Pillow, NumPy and ONNX Runtime |
| GAR interval coverage at a 90% level | 92.3% with 20 pairs, 90.7% with 60 pairs | Interval study, synthetic seam model, 3,000 new samples per setting |
| Converted dry, ash-free fit instead | 84.7% with 20 pairs, 77.6% with 60 pairs | Same study |
| Training from scratch | 3 min 59 s and 4 min 44 s | Two runs, 4,960 photos rendered with two worker processes while other builds ran; byte-identical features and ONNX hash |

In the seeded demo, the new seam is 330 kcal/kg richer by construction; its lab batch put 5 of the last 10 results outside their intervals, the drift check flagged it, and the next calibration version absorbed it. These are outputs of an invented scenario, not measured performance.

## Not validated

- Real photos: the classifier has never seen a photograph of real rock or coal; field accuracy, set sizes and coverage on real photos are unknown
- Real coal data: the calibration, intervals, rank candidates and drift check have only met a synthetic seam model; how many field-to-lab pairs a real site needs is unknown
- Real instruments: no portable proximate kit or handheld XRF has been connected; the pXRF parser reads a generic CSV layout, not a specific vendor export
- Real users: no geologist or quality control officer has used the app; sunlight legibility, glove use and the Indonesian wording have not been tested with field staff
- Native builds: no Android or iOS build has been made or run on a device. The camera, barcode scanner, file storage, SQLite queue and on-phone decoding have native code paths that were type-checked; of these only the SQLite queue's SQL was exercised, through sql.js in a unit test. The web export is the target that was run
- Production: no authentication, TLS, backups, monitoring, load test or security review; the Dockerfile and compose file were validated with `docker compose config` only and never built or started; the CI workflow has never run because the repository has no remote

## Known limits

- Eight synthetic classes; a real site needs its own classes and labelled calibration photos, and conformal coverage holds only while new photos resemble them
- The feature guard catches photos that are not rock, not rock photographed differently; that shift shows only over time through lithology coverage in reconciliation
- The calibration is linear in three field features with one model per site; seams with different behaviour share it until drift is flagged and a refit absorbs them
- Bed moisture for rank is the site's median lab equilibrium moisture; the app does not run an equilibrium moisture procedure, and agglomerating character is unknown unless entered
- NAR without an ultimate analysis is a range from the site's hydrogen history and leaves out the small oxygen and nitrogen term
- pXRF thresholds are illustrative defaults; there are no matrix corrections, and the arsenic and lead overlap is a warning, not a correction
- The drift check uses a fixed window of ten results and a one-sided binomial test at 5 per cent, with no correction for repeated checks
- Photo quality hints cover low resolution and washed-out highlights only; a darkness hint would fire on every coal photo, and there is no blur hint
- On-phone screening decodes JPEGs in JavaScript, which is slow for full-resolution camera photos, and matched the server on 38 of 40 demo photos, not all
- In Bahasa Indonesia, explanations written by the API (coal notes, pXRF recommendations and caveats, the drift sentence, lab import row issues) still arrive in English; the API would need to send message codes for the app to translate them
- On the web target the queue lives in browser storage (a few megabytes), so photos are downscaled to at most 1,280 pixels and a full store is reported to the user
- Single-tenant SQLite store with no user accounts or roles
