# Screening API

FastAPI service in `api/src/field_scanner/`. Run it with `npm run api` (http://127.0.0.1:8000); the interactive schema is at `/docs` while it runs. Settings come from `SCANNER_*` environment variables, listed in `.env.example`. No endpoint needs a key: authentication is out of scope for the prototype (see `docs/status.md`).

Every response carries `X-Request-ID`, taken from a well-formed incoming header (8 to 64 characters of letters, digits, `.`, `_`, `-`) or created. Every log line written during the request carries the same ID.

## Endpoints

| Method and path | Purpose |
| --- | --- |
| `GET /health` | Status, product version, database state and the served model (`model_id`, `model_version`, short ONNX hash, `trained_on: "synthetic textures"`) |
| `POST /v1/samples` | Sync target of the app's offline queue: store and screen one capture. `201` with the sample view; `200` with the stored view when the same `client_capture_id` is replayed; `409 sample_conflict` when a different capture reuses the sample ID |
| `GET /v1/samples?site_id=&limit=` | Sample summaries, newest first: prediction set, GAR interval, raised mineral flags, status, photo URL |
| `GET /v1/samples/{sample_id}` | Full sample view: field values, rock screening, coal estimate, pXRF summary, chain of custody, lab comparison |
| `GET /v1/samples/{sample_id}/photo` | The stored photo, addressed by its SHA-256 on disk |
| `POST /v1/samples/{sample_id}/dispatch` | Send a screened sample to the lab under a batch number (`{"lab_batch", "actor"}`); `409 invalid_transition` once its result is in |
| `POST /v1/lab-results` | Import a lab CSV (`{"csv": "..."}`); returns imported and updated counts, per-row issues and the new calibration version of each site touched |
| `GET /v1/reconciliation?site_id=` | Residuals of every as-screened estimate against its assay, interval coverage, the drift check, field kit bias, prediction-set coverage against logged lithology, and the calibration history |
| `GET /v1/sites` | Sites with samples, how many are assayed, and the current calibration version |
| `POST /v1/screen/photo` | Stateless rock screening of one photo (`{"photo": {"media_type", "data_base64"}}`): prediction set, scores, `unfamiliar_photo`, and `no_class_passed` when the set is only the fallback top class |
| `POST /v1/coal/estimate` | Stateless coal estimate from field values against a site's current calibration |
| `POST /v1/coal/convert` | Convert a calorific value between `ar`, `ad`, `d` and `daf`, with MJ/kg and Btu/lb |
| `POST /v1/coal/rank` | ASTM D388 groups from proximate values and a gross calorific value on the bed moisture basis |
| `POST /v1/xrf/parse` | Parse a pXRF CSV and return readings, row issues and the flag summary |

### Sample submission

```json
{
  "sample_id": "CP-26-0190",
  "client_capture_id": "6f2a0c6e-7c0b-4d1f-9a4e-3b8d2c1f0a11",
  "site_id": "demo-coal-pit",
  "captured_at": "2026-10-14T09:21:00+07:00",
  "captured_by": "Rina Kartika",
  "pit_block": "PB-05",
  "location": { "latitude": -0.95281, "longitude": 116.70139, "accuracy_m": 7 },
  "photo": { "media_type": "image/jpeg", "data_base64": "..." },
  "field_proximate": { "basis": "ar", "total_moisture": 29.4, "ash": 4.6, "volatile_matter": 33.9 },
  "pxrf_csv": null,
  "notes": null
}
```

- `sample_id` is upper-case letters, digits and hyphens (3 to 32); `site_id` lower-case with hyphens
- `captured_at` must carry a time zone
- Every part after the identity is optional, but the app refuses to queue a capture with no photo, no field values and no pXRF file
- `field_proximate` takes `basis` (`ar` or `ad`), `total_moisture`, `air_dried_moisture` (required for `ad`), `ash`, `volatile_matter`, and optionally `fixed_carbon` (must close the analysis within 0.5 points), `total_sulfur`, `agglomerating` and an `ultimate` analysis on the dry basis (`carbon`, `hydrogen`, `oxygen`, `nitrogen`, `sulfur`)
- The photo may be JPEG, PNG or WebP up to 8 MB (`SCANNER_MAX_PHOTO_BYTES`)

### Lab results CSV

Header names are case-insensitive; only `sample_id` and `reported_at` are required. A bad row is reported with its row number and column, and the other rows still import. A later import for a sample replaces its earlier result.

| Column | Meaning |
| --- | --- |
| `sample_id`, `reported_at` | Sample ID as on the bag; report date (`2026-10-13`) |
| `lab_name`, `lab_batch` | Laboratory and batch |
| `total_moisture`, `air_dried_moisture` | Per cent |
| `ash_ad`, `volatile_matter_ad`, `fixed_carbon_ad`, `total_sulfur_ad` | Air-dried basis, per cent |
| `gross_ad_kcal_kg` | Gross calorific value, air dried (GAD) |
| `hydrogen_daf` | Hydrogen, dry ash free, for NAR ranges |
| `equilibrium_moisture` | For the ASTM D388 bed moisture |
| `au_fire_assay_ppm`, `cu_ppm`, `ni_pct` | Mineral assays |
| `lithology` | Logged rock class key (`coal_medium_rank`, `quartz_vein`, ...) to check prediction sets |

`npm run api:seed` writes the demo batch still at the lab to `data/demo/lab-results-LAB-2610-D.csv`, ready to import from the app's Lab screen.

## Errors

Every non-2xx response has one shape, built in one place (`errors.py` and `request_context.py`):

```json
{ "error": { "code": "sample_conflict", "message": "This sample ID is already registered from another capture.", "details": null, "request_id": "6f1c2b1e3c554c1a" } }
```

| Code | Status | When |
| --- | --- | --- |
| `validation_error` | 422 | A request or a coal calculation input is missing or out of range; `details` lists `{loc, msg}` per field |
| `unreadable_photo` | 422 | The photo bytes are not an image, or the image is smaller than 64 pixels |
| `not_found` | 404 | No such sample or photo |
| `sample_conflict` | 409 | A different capture already holds this sample ID |
| `invalid_transition` | 409 | Dispatch of a sample whose lab result is already in |
| `payload_too_large` | 413 | The decoded photo is larger than the limit |
| `method_not_allowed` | 405 | Wrong HTTP method |
| `bad_request` | 400 | Any other client error |
| `internal_error` | 500 | An unexpected failure; the cause goes to the log under the request ID, never to the client |

`message` comes from `messages.py`. A client never receives exception text, SQL or a stack trace; a test raises an exception containing a fake password and checks that it does not appear in the response. The app maps each code to its own copy and shows the request ID as a reference when the server answered.
