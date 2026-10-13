# Rock & Coal Field Scanner

Indicative field screening for coal and mineral sites: a phone app that works without signal, a screening API, and the ML pipeline behind its rock classifier. Version 0.1.0, a working prototype on synthetic data. It is not an assay and does not claim to be one.

## The problem

Field geologists and quality control staff at Indonesian coal and mineral sites wait days for laboratory assays, yet many decisions in the pit cannot wait: which face to keep sampling, whether a bag is worth the lab's queue, whether a vein deserves a fire assay. They want an indicative answer on the spot: what rock this is, the likely coal rank and calorific range, and whether there is any sign of gold, copper or nickel mineralisation.

A phone photo cannot measure calorific value or gold grade. So the product has to be honest about what it knows: it combines a photo classifier, field kit measurements and handheld XRF readings into an indicative result with its uncertainty stated, keeps a chain of custody from the bag label to the lab, and lets the lab's results recalibrate the estimates for that site.

## What the prototype does

- **Capture offline.** Photo from the camera or the library, sample ID typed or scanned from the bag's QR code or barcode, GPS with its accuracy, optional moisture, ash and volatile matter (and fixed carbon or sulfur when the kit reports them), optional pXRF CSV export. Each capture goes into a local queue and syncs when there is signal, safely retried and never duplicated
- **Screen the rock as a set, not a label.** The API returns every rock class that passes a split conformal threshold at 90 per cent target coverage, with the model's scores, a check for photos unlike any rock it was trained on, and photo quality hints. The phone runs the same classifier offline the moment a photo is chosen, so a first read needs no signal
- **Estimate coal quality with its basis and interval.** GAR, GAD, NAR, dry and dry ash-free values in kcal/kg and MJ/kg, each as a range from the site's own calibration, the field values it came from, and every ASTM D388 rank the interval reaches. No site calibration means no calorific number, only the reason
- **Flag minerals carefully.** pXRF readings keep their detection limits and errors; gold, copper, nickel, iron and sulfur are flagged against configurable thresholds, and gold is always a request for fire assay, never a grade
- **Close the loop with the lab.** Dispatch by batch, import lab results by sample ID, compare each estimate with its assay, refit the site calibration as a new version, and watch for drift
- **Stay legible in the field.** The Field kit design system: high contrast for sunlight, 48 dp targets for gloves, one primary action per screen, "Indicative screening, not an assay" on every screen, and English or Bahasa Indonesia from Settings

## Screenshots

Captured by `npm run screenshots` from the running API and the Expo web export, with the seeded synthetic demo data.

| | |
| --- | --- |
| ![Capture a sample](docs/screenshots/01-capture-sample.png) | ![Sync queue](docs/screenshots/03-sync-queue.png) |
| `01-capture-sample.png`: a new sample on a 390 by 844 phone screen, already screened on the phone | `03-sync-queue.png`: three captures waiting for signal, each with its on-phone set |
| ![Mineral flags](docs/screenshots/05-mineral-flags.png) | |
| `05-mineral-flags.png`: pXRF flags on a quartz vein with fire assay advice and the arsenic and lead caveat | |

![Screening result](docs/screenshots/02-screening-result.png)

`02-screening-result.png`: a two-class prediction set and a GAR range with every basis, on a 1440 by 900 desktop

![Lab reconciliation](docs/screenshots/04-lab-reconciliation.png)

`04-lab-reconciliation.png`: residuals by lab batch, the drift check flagging a new seam, and the calibration versions

## Architecture

```
mobile/ (Expo app)  --sync-->  api/ (FastAPI, SQLite)  <--lab CSV--  laboratory
                                     |
                         models/rock-texture (ONNX, conformal thresholds)
                                     ^
                         ml/ (synthetic textures, training, calibration)
                         libs/scanner-core/ (features and conformal maths shared by both)
```

The app screens each photo offline with a TypeScript port of the classifier (`docs/on-device.md`) and owns each capture until the API acknowledges it under the capture's own ID. The API screens the photo with ONNX Runtime and the conformal thresholds pinned to that exact graph, parses and flags pXRF readings, estimates coal quality from field values with the site's current calibration, and records every custody step. Lab imports refit the calibration as a new version and feed the reconciliation the app shows. More in `docs/architecture.md`; the methods are in `docs/coal-quality.md`, `docs/ml.md` and `docs/pxrf.md`, the endpoints in `docs/api.md`, the design in `docs/design-system.md`.

| Path | What |
| --- | --- |
| `mobile/` | Expo and React Native app (TypeScript) for Android, iOS and the web |
| `api/` | Screening API (Python 3.12, FastAPI) |
| `ml/` | Synthetic data generator, training, ONNX export and evaluation |
| `libs/scanner-core/` | Image preparation, features, conformal prediction and the feature guard |
| `models/rock-texture/` | The served model bundle and its model card |
| `fixtures/` | Synthetic demo photos and pXRF exports |
| `docs/` | Architecture, methods, API, design system, status, screenshots |

## Run it on Windows

Needs Node 24 with npm 11 and uv 0.12; uv installs Python 3.12 itself. Every command runs from the repository root in PowerShell or Git Bash. `make` targets exist for machines that have it, and each one maps to the npm script shown here.

```
npm run setup          # Python 3.12, the uv workspace and the mobile app's packages
npm run api:seed       # a fresh demo database: two sites, 83 samples, lab batches, calibrations
npm run api            # the API on http://127.0.0.1:8000 (schema at /docs)
npm run mobile:web     # the Expo dev server; press w to open the app in a browser
```

The app talks to `http://localhost:8000` unless `EXPO_PUBLIC_API_URL` says otherwise, and the address can be changed in its Settings screen. On a phone, run `npm --prefix mobile run start`, open the project in Expo Go, and set the server address to the computer's LAN address; this path has not been tried on a device yet. The seed also writes `data/demo/lab-results-LAB-2610-D.csv`, the batch still at the lab: import it from the Lab screen to watch the calibration refit.

Everything the API stores goes to `data/` (git-ignored). No key, token or account is needed: there are no external services.

## Test and check

```
npm run test           # pytest (scanner core, ML, API) and Vitest (mobile, two workers)
npm run check          # Ruff, Biome, repository text rules, mypy strict, TypeScript
npm run build          # Python wheels and the Expo web export
npm run ci             # all of the above, as CI runs it
npm run screenshots    # seed, start the API and the web export, capture docs/screenshots, stop everything
npm run compose:check  # validate docker-compose.yml without starting anything
```

Tests run offline with no Docker, GPU or API key. The screenshot script needs the web export (`npm run build:mobile`) and Google Chrome or a Playwright Chromium.

## Retrain the classifier

```
npm run ml:train          # render 4,960 synthetic photos (cached in data/ml), train, export, calibrate, report
npm run ml:contact-sheet  # ml/reports/synthetic-contact-sheet.png
npm run ml:demo-photos    # fixtures/demo-photos
npm run ml:device         # the phone's model bundle, read from the served ONNX graph
npm run ml:parity         # the fixture the app's tests compare its TypeScript port against
npm run study:intervals   # the calorific interval simulation study, docs/results/interval-study.json
```

A from-scratch training run took about four to five minutes on the development machine and reproduced the committed ONNX graph byte for byte. A change to the features or the classes needs a retrain followed by `ml:device` and `ml:parity`, because the API refuses a bundle whose hashes or feature recipe do not match its model card and the app's tests check the phone's bundle against the same card.

## Status

A working prototype: the engine, API and app are built and tested on synthetic data. The classifier has never seen a real rock photo, the coal calibration has never met a real seam, and no geologist has used the app yet. `docs/status.md` lists what is implemented, how it is tested, what is not validated and the known limits.

Third-party assets: the Atkinson Hyperlegible typeface (SIL Open Font License 1.1) through `@expo-google-fonts/atkinson-hyperlegible`, Material Community Icons through `@expo/vector-icons`, and the `jpeg-js` decoder (BSD-3-Clause) for on-phone screening. No pretrained model or external dataset is used; every image the classifier has seen was generated by `ml/`.
