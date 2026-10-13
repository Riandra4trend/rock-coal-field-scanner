# On-device screening

A pit face often has no signal, so the app does not wait for the server to say what a photo looks like. It runs the same rock classifier on the phone, offline, as soon as a photo is chosen, shows the resulting prediction set as "Screened on this phone", stores it with the queued capture, and lets the server screen the photo again when the sample syncs. The server's result stays the result of record; the on-phone set is an early, indicative read.

Code: `mobile/src/lib/vision/`. Export: `ml/src/scanner_ml/device.py` and `parity.py`. Tests: `mobile/src/lib/vision/*.test.ts`, `ml/tests/test_device.py`.

## What runs on the phone

1. **Decode.** A JPEG is decoded in JavaScript with `jpeg-js`, on the web export and in the native app alike (`lib/vision/jpeg.ts`); on the web, PNG and WebP fall back to the browser's canvas. The decoder refuses photos above 16 megapixels
2. **Prepare.** The centre square is cut out and box-resized to 128 by 128 pixels with a port of Pillow's box resampling, including its fixed-point coefficients and the rounding between the horizontal and vertical passes (`lib/vision/resize.ts`), then scaled to [0, 1] with the same float32 rounding NumPy applies
3. **Features.** The 54 texture features are a line-by-line port of `scanner_core/features.py`: colour statistics with NumPy's percentile interpolation and remainder rule, the grey-level co-occurrence properties, rotation-invariant uniform local binary patterns with NumPy's pairwise two-by-two mean, and gradient structure (`lib/vision/colour.ts`, `glcm.ts`, `lbp.ts`, `gradient.ts`)
4. **Classify.** The features are rounded to float32, as the server feeds them to ONNX Runtime, then standardised and passed through the multinomial logistic regression and softmax (`lib/vision/classifier.ts`)
5. **Set and guard.** The class-conditional conformal thresholds for 90 per cent target coverage give the prediction set, an empty set falls back to the top class and says so, and the Mahalanobis feature guard flags photos unlike the training photos (`lib/vision/screen.ts`)

## Where the weights come from

`npm run ml:device` reads the weights out of the shipped ONNX graph itself (its `Scaler` and `LinearClassifier` nodes), adds the thresholds from the model card and the feature guard, and writes `mobile/src/assets/rock-texture-device.json` (68 KB) with the graph's SHA-256. Nothing on the phone comes from a separate training artefact, so the phone runs the model the API serves:

- `ml/tests/test_device.py` checks that the bundle's arithmetic reproduces ONNX Runtime's probabilities and that the committed bundle equals a fresh export
- `mobile/src/lib/vision/features.test.ts` checks that the bundle names the committed ONNX hash, classes and thresholds

## How closely the phone matches the server

`npm run ml:parity` writes `mobile/src/lib/vision/fixtures/parity.json` from the Python pipeline, and the app's tests compare against it:

- **Resampling:** four random images (shrinking by 3, by 3.125 and by 3.08 after an off-centre crop, and enlarging) resize to exactly Pillow's bytes
- **Features and classifier:** for three demo photos prepared by the server's own decode, crop and resize, the 54 features match the server's at float32 precision, the probabilities match to 1e-9, and the prediction sets and guard distances match
- **The whole path from JPEG bytes:** on the 40 demo photos, the phone's prediction set (jpeg-js decode and the TypeScript pipeline) was identical to the server's (Pillow decode, NumPy features, ONNX Runtime) for 38. The two differences are medium-rank coal photos where one side's set added or dropped the neighbouring high-rank class: the two JPEG decoders differ slightly in how they rebuild colour, and dark coal photos sit close to the medium and high rank boundary. The test fails if agreement falls below 38 of 40

Getting there needed one change on the server: the grey image was a matrix product, which BLAS may compute with fused multiply-adds that JavaScript cannot repeat, so grey-level and LBP comparisons could flip by one unit in the last place. The recipe now writes the luma as three products summed left to right (`texture-v2`), and the classifier was retrained on it.

## Limits

- Only the web export has been run; the native decode path through `expo-file-system` and `jpeg-js` is type-checked but has not been exercised on a phone
- Decoding a full-resolution camera photo in JavaScript is slow and memory hungry; a production build would decode at reduced resolution natively (for example with an image manipulation module) and accept, and measure, the small difference that introduces
- The on-phone set uses the thresholds for one target coverage (0.9); a site that changes `SCANNER_TARGET_COVERAGE` needs a matching export
- Like the server's, the phone's classifier was trained on synthetic textures only
