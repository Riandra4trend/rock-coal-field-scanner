# Architecture

Three parts share one repository and one version: a field app that works without signal, a screening API that holds the science and the records, and an ML pipeline that produces the model bundle the API serves. A shared Python library keeps training and serving on identical image preparation, features and conformal maths.

```
  Phone (Expo, React Native)                 Screening API (FastAPI, SQLite)              Laboratory
 +----------------------------+            +---------------------------------+         +------------+
 | Capture: photo, label scan,|            | Intake: idempotent sync,        |         | Assays by  |
 | GPS, field kit values,     |  sync when | photo screening, pXRF flags,    |  batch  | sample ID  |
 | pXRF CSV                   | ---------> | coal estimate, custody events   | ------> | (CSV)      |
 | Offline queue (SQLite on   |  signal    |                                 |         +-----+------+
 | the phone, browser storage |            | Coal engine: bases, units, GAR, |               |
 | on the web target)         | <--------- | GAD, NAR, Dulong, rank          |   import      |
 | Results, lab comparison,   |  views     |                                 | <-------------+
 | reconciliation, settings   |            | Site calibration: versioned     |
 +----------------------------+            | refits, holdout, drift check    |
                                           +----------------+----------------+
                                                            | loads, verifies SHA-256
                                           +----------------+----------------+
                                           | models/rock-texture: ONNX graph,|
                                           | model card with conformal       |
                                           | thresholds, feature guard       |
                                           +----------------+----------------+
                                                            | written by
                                           +----------------+----------------+
                                           | ml/: synthetic textures, phone  |
                                           | camera simulation, training,    |
                                           | ONNX export, calibration, report|
                                           +---------------------------------+
```

## Components

| Component | Where | Responsibility |
| --- | --- | --- |
| Scanner core | `libs/scanner-core/` | Photo decoding and preparation, the 54 texture features, rock classes, split conformal prediction, the feature guard. Imported by both `ml/` and `api/` |
| ML pipeline | `ml/` | Procedural texture recipes, surface conditions and phone camera simulation, cached feature splits, logistic regression, ONNX export, thresholds, evaluation report and model card |
| API platform | `api/src/field_scanner/{app,settings,logs,errors,request_context,messages,version}.py` | App factory, settings, JSON logs with redaction, typed errors and the one error envelope, request IDs, user-facing copy, the product version |
| Vision | `api/.../vision/` | Loading and verifying the model bundle; screening a photo into a prediction set with quality hints |
| Coal engine | `api/.../coal/` | Bases (ISO 1170, ASTM D3180), units, trade expressions, ISO 1928 net value, Dulong, proximate closure, the least-squares calibration with prediction intervals, ASTM D388 rank |
| pXRF | `api/.../xrf/` | CSV parsing with censored values, element rules from configurable thresholds, flags and recommendations |
| Services | `api/.../services/` | Intake (sync), custody (dispatch), lab import, site profile and refit, reconciliation and drift, the views the app reads |
| Store | `api/.../store/` | SQLite with forward-only migrations; samples, pXRF readings, lab results, calibration versions and custody events |
| Demo | `api/.../demo/` | Synthetic coal truth, field kit and lab readings, pXRF shots, the seeded story, the interval study |
| App | `mobile/src/` | Expo Router screens, offline queue and sync engine, API client, validation, formatting, English and Bahasa Indonesia copy, the Field kit design tokens and components |
| On-phone screening | `mobile/src/lib/vision/` | JPEG decoding, Pillow-exact box resize, the 54 features, the classifier, conformal set and feature guard in TypeScript, from a bundle exported from the served ONNX graph |

## Data flow

1. **Capture.** The geologist takes or picks a photo, which the phone screens offline at once (`docs/on-device.md`), scans the bag's QR or barcode (or types the ID), and the app takes a GPS fix with its reported accuracy. Field values are optional and validated on the phone (ranges, closure to 100 per cent, fixed carbon by difference); a pXRF CSV is previewed to show its elements and warn when it names another sample. The capture goes into the local queue with two client-generated IDs: a local ID and a capture ID for idempotent sync
2. **Sync.** The queue syncs in capture order, automatically every 30 seconds and on demand. A transient failure (offline, timeout, server error) waits with a growing back-off (30 seconds up to 15 minutes); a refusal (validation, conflict) is marked "needs attention" and never retried blindly; a sync interrupted by the app closing returns to the queue on the next start. A synced capture keeps its photo on the phone until the user removes synced samples in Settings, which deletes the queue entries and their photo files
3. **Screening.** The API replays a known capture ID instead of creating a duplicate, and refuses a different capture that reuses a sample ID, because two bags must never share a label. It decodes the photo, computes features and probabilities, returns the conformal prediction set, the feature guard result and quality hints, stores the photo by its SHA-256, parses and flags the pXRF readings, and estimates coal quality against the site's current calibration and lab history. Custody records "captured" and "synced"
4. **Dispatch.** A screened sample is sent to the lab under a batch number; custody records who sent it and when
5. **Lab import.** The lab's CSV is matched by sample ID row by row. Each result closes the chain of custody, and every site touched by the import gets a new calibration version fitted on all its field-to-lab pairs, with a leave-one-pit-block-out check
6. **Reconciliation.** Each assayed sample's residual is computed against the estimate the field team actually saw, with the calibration version of that moment. The drift check looks at the last ten results; prediction sets are checked against logged lithology; the field kit's moisture and ash bias against the lab is reported

## Key decisions

**A prediction set, never a bare label.** The classifier's top class is often wrong between neighbouring coal ranks, and a geologist acting on a confident wrong label is worse off than one told "high or medium rank appearance". Split conformal prediction with class-conditional thresholds gives each class its own coverage guarantee on photos like the calibration photos, and a class with too few calibration photos is always included rather than dropped (`scanner_core/conformal.py`).

**Thresholds are pinned to the exact graph.** Conformal thresholds are only valid for the probabilities they were computed on, so they are computed from the exported ONNX graph itself, and the API refuses to start when the bundle's SHA-256, feature recipe or class order does not match its model card (`vision/bundle.py`). Training and serving import the same feature code, and the synthetic training photos travel the same JPEG decode and resize path as a field photo.

**Two different checks for two different failures.** A photo that is not rock at all is caught by the feature guard's Mahalanobis distance. A photo that is rock but taken unlike the calibration photos (darker, blurrier) is not caught by any per-photo check, as the shifted test set showed; it is caught over time by reconciliation, which reports how often lab-logged lithology fell inside the prediction sets.

**Calibrate GAR on the site's own field-to-lab pairs, and never invent a default.** The calorific estimate is a least-squares fit of lab GAR on field features with a Student-t prediction interval. Fitting on field inputs rather than lab inputs puts the field kit's error inside the interval; fitting GAR directly rather than a dry, ash-free value converted with field moisture kept the interval honest in the simulation study (`docs/coal-quality.md`). Until a site has enough pairs there is no calorific number at all, only the reason.

**Versions are never overwritten.** Each lab import creates a calibration version; each estimate stores the version it used; residuals are computed against what was shown in the field. History cannot be rewritten by a refit, and drift is visible as a step between batches.

**Rank is a list, not a guess.** ASTM D388 needs bed moisture and agglomerating character, neither visible in a photo. The estimate uses the site's equilibrium moisture when the lab has measured it, says when it falls back to total moisture, returns both candidates when agglomerating character decides, and classifies the whole calorific interval, so a sample near a boundary shows both groups.

**Censored pXRF values stay censored.** "Below detection" is never zero and never the limit, an undetected element whose detection limit is above the threshold is "inconclusive", a flag needs its lower error bound to clear the threshold, and gold is always a request for fire assay.

**Offline first, idempotent sync.** A pit face often has no signal. The phone owns the capture until the server acknowledges it under the client's capture ID, so retries are safe and duplicates impossible, while a reused label is refused and shown to the user rather than silently merged.

**Screen on the phone, decide on the server.** The phone runs the same classifier, thresholds and guard offline, so a geologist without signal still sees a prediction set; the weights are read out of the served ONNX graph, and parity tests pin the port to the server's features bit for bit on prepared pixels. The server screens the photo again on sync and its result is the one recorded, because the two JPEG decoders differ slightly (38 of 40 demo photos gave identical sets).

**One code path for phone and web.** Native-only modules (SQLite, the file system, the key-value store) sit in `*.native.ts` twins of web modules, so the same app runs as an Expo web export for tests and screenshots: on the web the queue lives in browser storage, photos are downscaled to at most 1,280 pixels before they are stored, and a full store is reported to the user instead of failing silently.

**Two languages without forking the screens.** Every message object is a catalogue with an English and a Bahasa Indonesia side behind the same keys, the type system refuses an Indonesian catalogue with a missing key, and changing the language in Settings remounts the screens. Explanations the API writes stay English until the API sends message codes.

**SQLite for the prototype.** One file, forward-only migrations, short transactions. A deployment with many devices would move to a server database with spatial support and object storage for photos; nothing in the services depends on SQLite beyond the store module.

**Logs that can be shared.** Every log line is one JSON object with the version and the request ID, and sampler names, GPS positions and photo payloads are masked by key, because a mining site's sample locations are confidential.
