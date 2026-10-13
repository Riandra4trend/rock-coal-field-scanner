# Rock texture classifier: evaluation on synthetic data

Every number below comes from procedurally generated images, not field photos. Accuracy and coverage on real rock photos are unknown until a labelled field set exists.

- Model `rock-texture` 1.1.0, features `texture-v2`, generator `synth-v1`
- ONNX SHA-256 `ee6dd9a3ce4b8544cf75041573117a15179731aa1a88b50ccf102e39a283cd6c`
- Generated 2026-10-13T20:14:02+00:00; features loaded from the data/ml cache, fitting took 0.14 s (CPU only)

## Splits

| Split | Photos per class | Seed | Camera profile |
| --- | --- | --- | --- |
| train | 240 | 101 | field |
| calibration | 150 | 202 | field |
| test | 150 | 303 | field |
| shifted_test | 80 | 404 | shifted |

## Synthetic test set (field camera profile)

Top-1 accuracy: 91.8%

Photos flagged as unfamiliar by the feature guard: 1.6%

| Class | Recall |
| --- | --- |
| coal_low_rank | 90.7% |
| coal_medium_rank | 80.7% |
| coal_high_rank | 85.3% |
| sandstone | 98.7% |
| claystone | 90.0% |
| limestone | 92.0% |
| quartz_vein | 96.7% |
| laterite | 100.0% |

### Conformal prediction sets

| Mode | Target | Empirical coverage | Mean set size | Singletons |
| --- | --- | --- | --- | --- |
| marginal | 95.0% | 95.6% | 1.08 | 91.7% |
| marginal | 90.0% | 91.8% | 1.00 | 100.0% |
| marginal | 80.0% | 91.8% | 1.00 | 100.0% |
| class_conditional | 95.0% | 97.4% | 1.24 | 79.8% |
| class_conditional | 90.0% | 93.6% | 1.05 | 95.3% |
| class_conditional | 80.0% | 91.9% | 1.00 | 100.0% |

### Confusion matrix

| True \ predicted | coal_low_rank | coal_medium_rank | coal_high_rank | sandstone | claystone | limestone | quartz_vein | laterite |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| coal_low_rank | 136 | 10 | 1 | 0 | 1 | 1 | 1 | 0 |
| coal_medium_rank | 9 | 121 | 17 | 0 | 1 | 2 | 0 | 0 |
| coal_high_rank | 2 | 18 | 128 | 0 | 0 | 1 | 1 | 0 |
| sandstone | 1 | 0 | 0 | 148 | 0 | 1 | 0 | 0 |
| claystone | 3 | 1 | 2 | 0 | 135 | 7 | 2 | 0 |
| limestone | 1 | 0 | 2 | 0 | 6 | 138 | 3 | 0 |
| quartz_vein | 0 | 1 | 1 | 0 | 2 | 1 | 145 | 0 |
| laterite | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 150 |

## Shifted synthetic test set

Top-1 accuracy: 63.4%

Photos flagged as unfamiliar by the feature guard: 1.1%

| Class | Recall |
| --- | --- |
| coal_low_rank | 66.2% |
| coal_medium_rank | 35.0% |
| coal_high_rank | 80.0% |
| sandstone | 68.8% |
| claystone | 76.2% |
| limestone | 36.2% |
| quartz_vein | 58.8% |
| laterite | 86.2% |

### Conformal prediction sets

| Mode | Target | Empirical coverage | Mean set size | Singletons |
| --- | --- | --- | --- | --- |
| marginal | 95.0% | 69.1% | 1.21 | 78.9% |
| marginal | 90.0% | 63.4% | 1.00 | 100.0% |
| marginal | 80.0% | 63.4% | 1.00 | 100.0% |
| class_conditional | 95.0% | 67.3% | 1.45 | 60.8% |
| class_conditional | 90.0% | 63.9% | 1.05 | 94.8% |
| class_conditional | 80.0% | 63.4% | 1.00 | 100.0% |

### Confusion matrix

| True \ predicted | coal_low_rank | coal_medium_rank | coal_high_rank | sandstone | claystone | limestone | quartz_vein | laterite |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| coal_low_rank | 53 | 6 | 3 | 1 | 14 | 0 | 1 | 2 |
| coal_medium_rank | 19 | 28 | 21 | 2 | 9 | 0 | 0 | 1 |
| coal_high_rank | 6 | 5 | 64 | 1 | 4 | 0 | 0 | 0 |
| sandstone | 8 | 0 | 2 | 55 | 6 | 0 | 0 | 9 |
| claystone | 3 | 4 | 4 | 5 | 61 | 0 | 2 | 1 |
| limestone | 1 | 0 | 2 | 0 | 33 | 29 | 14 | 1 |
| quartz_vein | 0 | 0 | 5 | 6 | 20 | 2 | 47 | 0 |
| laterite | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 69 |

## Reading the shifted result

The shifted set uses darker exposure, missed focus and heavy JPEG compression that the calibration photos never had. Split conformal coverage is guaranteed only while new photos are exchangeable with the calibration photos, so a drop here is expected. The feature guard did not catch it either: darker, blurrier photos of rock stay inside the feature range the training set covers, so the guard is used only to reject photos that are not rock surfaces at all. Shift of this kind is caught by comparing prediction sets with lab-logged lithology, which the API reports as observed coverage, and a site must recalibrate on its own labelled photos.
