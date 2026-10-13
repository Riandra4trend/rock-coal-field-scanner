# Rock texture classifier

**The training, calibration and test images are procedurally generated textures, not field data.** No photograph of a real rock, coal seam or core tray was used anywhere. Every accuracy and coverage number below was measured on these synthetic images; accuracy on real photos is unknown until a labelled field set exists, and the app says so on every result.

Code: `ml/src/scanner_ml/` (generator, training, export, report), `libs/scanner-core/src/scanner_core/` (preparation, features, conformal prediction, feature guard, shared with the API). Report: `ml/reports/evaluation.md` and `evaluation.json`. Contact sheet: `ml/reports/synthetic-contact-sheet.png`.

## Classes

`coal_low_rank`, `coal_medium_rank`, `coal_high_rank` (coal by its appearance, not by its measured rank), `sandstone`, `claystone`, `limestone`, `quartz_vein`, `laterite`. The order is the order of the model's output columns (`scanner_core/classes.py`), and the API refuses a model card whose classes are in a different order.

## How each synthetic photo is made

1. **Texture recipe** (`synth.py`). Each class has a recipe that paints a 192 by 192 pixel surface from seeded noise primitives (`noise.py`: value and fractal noise, rotated and stretched fractal noise, warped sinusoidal bands, soft line masks, periodic lines, jittered-grid Worley cells, Gaussian spots, thin ellipse outlines). Colours get a shared brightness jitter and a small per-channel tint, and every recipe adds a fine surface grain
   - Low-rank coal: dull brown-black, earthy noise with fibrous streaks at a random angle; 30 per cent get darker banded layering, 60 per cent get Worley shrinkage cracks, up to four faint glints
   - Medium-rank coal: dark grey (a quarter of them browner) with warped bright and dull bands, cleats at right angles to the banding, 2 to 39 glints on the bright bands
   - High-rank coal: near-black blue-grey, smooth, half of them banded, with conchoidal sheen ripples and 4 to 44 strong glints
   - Sandstone: tan grains as Worley cells 1.6 to 5 pixels across, each with its own brightness, 3 per cent dark lithic grains, 8 per cent paler quartz grains, darker grain boundaries
   - Claystone: grey, greenish grey, brownish or dark carbonaceous (a quarter of them, overlapping low-rank coal on purpose), faint laminae, sometimes a dark streak or a hairline crack
   - Limestone: pale cream-grey micrite with shell-fragment outlines, one to four white calcite veins, sometimes a dark stylolite
   - Quartz vein: milky white facets with grey clouding, iron-oxide staining along fractures in 70 per cent, brassy sulfide-like specks in 40 per cent
   - Laterite: red-brown earthy ground with dark pisolitic nodules, lighter rims and yellow-ochre mottles
2. **Surface conditions** (`surface.py`). Independently, with 30 per cent probability each: wet (darker, with specular glints), dusty (blended towards a grey-brown dust colour in patches), and partly shadowed (a soft-edged shadow across part of the frame)
3. **Phone photography** (`camera.py`). The `FIELD` profile applies an uneven light gradient and vignette, a white balance error (standard deviation 0.05 per channel), exposure from 0.75 to 1.2, a gamma between 0.9 and 1.1, a Gaussian blur of up to 1.5 pixels, sensor noise and JPEG compression at quality 50 to 95. The `SHIFTED` profile, used only for evaluation, is darker (exposure 0.5 to 0.7), blurrier (1.4 to 2.4 pixels), noisier and more compressed (quality 35 to 55)
4. **The serving path.** The JPEG bytes are decoded, cropped to the centre square and box-resized to 128 by 128 pixels by the same `scanner_core.preprocess` functions the API runs on a field photo, then turned into features

Neighbouring coal ranks, and dark claystone against low-rank coal, overlap on purpose, so the classifier meets genuinely ambiguous photos and the prediction sets have something to do.

## Splits

| Split | Photos per class | Seed | Camera |
| --- | --- | --- | --- |
| train | 240 | 101 | field |
| calibration | 150 | 202 | field |
| test | 150 | 303 | field |
| shifted_test | 80 | 404 | shifted |

Each class of each split is rendered from its own seed (`[split seed, class index]`), so the result does not depend on the number of worker processes. Two from-scratch runs of `npm run ml:train` on the development machine (Windows 11, two worker processes, other builds running at the same time) took 3 minutes 59 seconds and 4 minutes 44 seconds, almost all of it rendering and featurising the 4,960 photos; fitting takes under a second. The second run, into a separate directory, reproduced byte-identical feature caches, the same ONNX SHA-256 (`ee6dd9a3...`) and the same feature guard as the committed model.

## Features and model

54 hand-built texture features in plain NumPy (`scanner_core/features.py`, recipe `texture-v2`), identical in training, serving and the app's TypeScript port (`docs/on-device.md`). The grey image is three explicit products summed left to right rather than a matrix product, so another platform can repeat every grey-level and LBP comparison bit for bit:

- 18 colour statistics: channel means and spreads, HSV saturation and value statistics with value percentiles, a saturation-weighted hue direction, the fraction of specular pixels, chromaticity
- 12 grey-level co-occurrence (GLCM) properties: contrast, dissimilarity, homogeneity, energy, correlation and entropy at distances 1 and 3, averaged over four directions, 16 grey levels; tests reproduce the classic worked example of the co-occurrence matrix
- 20 local binary pattern (LBP) bins: rotation-invariant uniform patterns with 8 neighbours at full and half resolution
- 4 gradient statistics: magnitude mean and spread, edge density and structure-tensor orientation coherence

The classifier is a standardisation step and a multinomial logistic regression (`C = 0.5`), exported with skl2onnx (opset 17) to a 3 KB ONNX graph. A test checks that ONNX Runtime and scikit-learn give the same probabilities to 1e-5.

## Prediction sets (split conformal)

The API never returns a single label. It returns the set of classes that pass a split conformal threshold (`scanner_core/conformal.py`):

- Nonconformity score of a labelled calibration photo: `1 - p(true class)`, with the probabilities taken from the exported ONNX graph itself, so the thresholds match the numbers the API compares at serving time
- Class-conditional (Mondrian) thresholds: for each class, the `ceil((n + 1)(1 - alpha))`-th smallest score among that class's calibration photos. Under exchangeability every class then gets its own coverage guarantee, and a rare, decisive class cannot hide behind a good average. A class with too few calibration photos for a finite threshold is always included, never dropped
- A class joins the set when `1 - p(class)` is at or below its threshold. When no class passes, the photo is unlike the calibration photos; the set falls back to the top class and the result says `no_class_passed`, so the app can tell the user instead of showing a confident single class
- The model card carries thresholds for target coverage 0.95, 0.9 and 0.8 in both class-conditional and marginal mode; the API serves class-conditional sets at `SCANNER_TARGET_COVERAGE` (0.9 by default)

At 90 per cent the class-conditional thresholds range from 0.064 (sandstone, which the model separates easily) to 0.748 (medium-rank coal), so a medium-rank coal photo keeps that class in its set as long as the model gives it more than 25 per cent.

## Feature guard

A photo that is not a rock surface at all should not get a confident answer. `scanner_core/guard.py` measures the Mahalanobis distance of the features from the training distribution (covariance shrunk 10 per cent towards its diagonal) and flags a photo beyond the 99th percentile of the calibration distances. Tests show it rejects a flat grey frame and a printed text page. It does not catch darker or blurrier photos of rock, which stay inside the training range; that kind of shift shows up as falling observed coverage in lab reconciliation, which compares prediction sets with lab-logged lithology.

## Model bundle

`models/rock-texture/` holds the ONNX graph, `feature-guard.json` and `model-card.json` (model version 1.1.0, SHA-256 of the graph and the guard, feature recipe, class order, conformal thresholds by mode and level, training data statement, synthetic metrics). The API refuses to start on a bundle whose hashes, feature recipe or class order do not match (`api/src/field_scanner/vision/bundle.py`), because thresholds are only valid for the exact graph they were computed on. `npm run ml:device` exports the same weights, thresholds and guard for the phone, and a retrain is followed by `npm run ml:device` and `npm run ml:parity` so the app's tests keep checking against the served model.

## Results on synthetic data

From `ml/reports/evaluation.md`:

| Synthetic set | Top-1 accuracy | Coverage at 90% target | Mean set size | Single-class sets | Flagged by the guard |
| --- | --- | --- | --- | --- | --- |
| Test, field camera (1,200 photos) | 91.8% | 93.6% | 1.05 | 95.3% | 1.6% |
| Shifted test, harsher camera (640 photos) | 63.4% | 63.9% | 1.05 | 94.8% | 1.1% |

- At a 95 per cent target the test set reached 97.4 per cent coverage with 1.24 classes per set
- Most confusions are between neighbouring coal ranks (medium-rank recall 80.7 per cent, high-rank 85.3 per cent), which is exactly where the sets widen
- `ml/tests/test_shipped_model.py` renders 120 fresh photos from a seed no split used and checks the shipped thresholds: they reached 91.7 per cent coverage with 1.07 classes per set
- On the shifted set coverage fell to 63 per cent: split conformal coverage holds only while new photos resemble the calibration photos. This is why a site must recalibrate on its own labelled photos before trusting the sets, and why reconciliation reports observed coverage against lab lithology

None of these numbers says anything about real rock.
