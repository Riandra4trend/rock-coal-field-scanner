# Handheld XRF import and mineral flags

Handheld XRF (pXRF) on a rough, unprepared rock face is semi-quantitative: surface roughness, moisture and grain size all change the reading, and low-grade gold usually sits below handheld detection limits. The prototype therefore turns pXRF readings into indicative flags that ask for a laboratory assay. It never reports a grade, and both caveats travel with every summary.

Code: `api/src/field_scanner/xrf/`. Tests: `api/tests/test_xrf.py`. Fixtures: `fixtures/pxrf/`.

## The CSV it reads

A generic long-format export: one row per element per reading (shot). Columns are matched by common names, case and spacing ignored:

| Meaning | Accepted headers | Required |
| --- | --- | --- |
| Sample ID | `sample_id`, `sample`, `sampleid`, `sample_no`, `id` | No, but when present it must match the sample being captured |
| Reading | `reading_id`, `reading`, `reading_no`, `shot`, `test_no` | No |
| Element | `element`, `analyte`, `symbol` | Yes |
| Value | `concentration`, `value`, `conc`, `result` | Yes |
| Unit | `unit`, `units` | No (ppm by default); `ppm`, `mg/kg`, `g/t`, `ppb`, `%`, `wt%`, `pct` |
| Error | `error`, `err`, `+/-`, `error_2sigma`, `uncertainty`, `2sigma` | No |
| Limit of detection | `lod`, `detection_limit`, `mdl`, `limit_of_detection` | No |
| Below-detection flag | `below_lod`, `<lod`, `bdl`, `censored` | No |
| Surface | `surface`, `presentation`, `sample_type` | No; `rough face`, `bag`, `cup` and similar map to `rough_face`, `bagged`, `prepared_cup` |

- Comma, semicolon and tab files are accepted. A semicolon file may use a decimal comma, as spreadsheet exports on Indonesian locale settings do (`fixtures/pxrf/laterite-semicolon.csv`)
- A value below the limit of detection (`<LOD`, `ND`, `BDL`, `n.d.`, `< 12.5`, or a set flag) is kept as censored with its limit when one is known. It is never turned into zero or into the limit itself
- Every value is converted to ppm. A bad row (unknown element, non-numeric or negative value, unknown unit, another sample's ID) is reported by row number and column and skipped; the good rows still load. A file with no usable reading is refused with `422` and one detail per problem row
- At most 5,000 rows per file

## Flags

Each element with a rule is evaluated over all its readings (`flags.py`):

| Level | When |
| --- | --- |
| `strong` | The best reading minus its reported error clears twice the threshold |
| `indicative` | The best reading minus its reported error clears the threshold |
| `borderline` | Only the reading itself clears the threshold; within its error it might not |
| `background` | Detected, at or below the threshold |
| `inconclusive` | Not detected, but the detection limit is above the threshold, so "not detected" cannot rule an anomaly out |
| `not_detected` | Not detected, with a detection limit below the threshold |

- Arsenic is marked uncertain wherever lead is as high or higher, because the main arsenic and lead X-ray lines overlap
- Recommendations follow from the raised flags: detected gold asks for fire assay to confirm; an arsenic or copper pathfinder anomaly suggests fire assay; copper, nickel, zinc or lead asks for a laboratory assay; high sulfur asks for a laboratory total sulfur
- Every summary carries two caveats: pXRF on rough rock is semi-quantitative, and only fire assay gives a gold grade

## Thresholds

The defaults in `thresholds.py` are illustrative demo values, not geochemical standards:

| Element | Threshold | Role |
| --- | --- | --- |
| Au | any detection | Target |
| Cu | 500 ppm | Target and gold pathfinder |
| Ni | 5,000 ppm (0.5%) | Target |
| Fe | 250,000 ppm (25%) | Indicator (laterite) |
| S | 10,000 ppm (1%) | Indicator (sulfides, coal sulfur) |
| As | 100 ppm | Gold pathfinder |
| Pb | 1,000 ppm | Interference check for arsenic |
| Zn | 1,000 ppm | Target |

A site sets its own from its background population: `SCANNER_XRF_THRESHOLDS` points at a JSON file such as `{"Cu": 400, "Ni": 8000, "Mo": 50}` in ppm. The API validates the file at start-up and refuses to start on a non-numeric, negative or unknown-element entry, rather than flagging readings against numbers nobody chose. A test starts the API with a nickel threshold of 20,000 ppm and checks that the laterite fixture's 1.62 per cent nickel then reads as background.

## Against the lab

When a sample's lab result arrives, its view puts each assay beside the highest pXRF reading: gold by fire assay, copper and nickel by laboratory assay. The demo seed models the gap on purpose (`api/src/field_scanner/demo/pxrf.py`): its synthetic fire assays sit between half and 1.1 times the highest pXRF gold reading, and vein samples with no pXRF gold carry 0.05 to 2.5 ppm, below the handheld detection limit. These are invented numbers that illustrate the workflow, not a measured comparison.
