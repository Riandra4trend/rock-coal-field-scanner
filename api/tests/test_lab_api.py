from datetime import date
from typing import Any

import numpy as np
from fastapi.testclient import TestClient

from field_scanner.demo.coal_truth import draw_truth, field_reading, lab_reading
from support import submission

LAB_HEADER = (
    "sample_id,reported_at,lab_name,lab_batch,total_moisture,air_dried_moisture,ash_ad,volatile_matter_ad,"
    "total_sulfur_ad,gross_ad_kcal_kg,hydrogen_daf,equilibrium_moisture,lithology"
)


def _coal_samples(
    client: TestClient, count: int, start: int, rng: np.random.Generator
) -> list[tuple[str, Any]]:
    created = []
    for index in range(count):
        sample_id = f"CP-26-{start + index:04d}"
        truth = draw_truth(rng)
        field = field_reading(truth, rng).model_dump(mode="json")
        response = client.post(
            "/v1/samples", json=submission(sample_id, field_proximate=field, pit_block=f"PB-0{index % 3 + 1}")
        )
        assert response.status_code == 201
        created.append((sample_id, truth))
    return created


def _lab_csv(samples: list[tuple[str, Any]], rng: np.random.Generator, reported: date) -> str:
    lines = [LAB_HEADER]
    for sample_id, truth in samples:
        lab = lab_reading(truth, rng)
        lines.append(
            f"{sample_id},{reported.isoformat()},Lab Uji Demo,LAB-T1,"
            f"{lab.total_moisture},{lab.air_dried_moisture},"
            f"{lab.ash_ad},{lab.volatile_matter_ad},{lab.sulfur_ad},{lab.gross_ad_kcal},{lab.hydrogen_daf},"
            f"{lab.equilibrium_moisture},coal_medium_rank"
        )
    return "\n".join(lines) + "\n"


def test_lab_import_builds_a_calibration_that_new_samples_use(client: TestClient) -> None:
    rng = np.random.default_rng(12)
    first = _coal_samples(client, 12, 1, rng)
    before = client.get("/v1/samples/CP-26-0001").json()["coal"]
    assert before["gar_kcal_per_kg"] is None and "No site calibration yet" in before["unavailable_reason"]
    result = client.post("/v1/lab-results", json={"csv": _lab_csv(first, rng, date(2026, 10, 1))}).json()
    assert result["imported"] == 12 and result["issues"] == []
    assert result["calibration_versions"] == {"test-site": 1}
    later = _coal_samples(client, 1, 50, rng)[0][0]
    coal = client.get(f"/v1/samples/{later}").json()["coal"]
    assert coal["calibration"]["version"] == 1
    gar = coal["gar_kcal_per_kg"]
    assert gar["lower"] < gar["estimate"] < gar["upper"]
    assert coal["nar_kcal_per_kg"]["estimate"] < gar["estimate"]
    assert coal["rank"]["bed_moisture_source"] == "equilibrium_moisture"
    assayed = client.get("/v1/samples/CP-26-0001").json()
    assert assayed["status"] == "assayed" and assayed["custody"][-1]["event"] == "assay_reported"
    assert assayed["lab"]["lithology"] == "coal_medium_rank"


def test_lab_rows_are_validated_one_by_one(client: TestClient) -> None:
    client.post("/v1/samples", json=submission("CP-26-0201"))
    text = "\n".join(
        [
            "sample_id,reported_at,gross_ad_kcal_kg,lithology",
            "CP-26-0201,2026-10-02,5800,coal_low_rank",
            "CP-26-0201,2026-10-02,5800,coal_low_rank",
            "CP-26-9999,2026-10-02,5800,",
            "CP-26-0201,yesterday,5800,",
            "CP-26-0201,2026-10-02,lots,",
            "CP-26-0201,2026-10-02,5800,granite",
        ]
    )
    result = client.post("/v1/lab-results", json={"csv": text}).json()
    assert result["imported"] == 1
    assert [(issue["row"], issue["column"]) for issue in result["issues"]] == [
        (3, "sample_id"),
        (4, "sample_id"),
        (5, "reported_at"),
        (6, "gross_ad_kcal_kg"),
        (7, "lithology"),
    ]


def test_dispatch_after_assay_is_refused(client: TestClient) -> None:
    client.post("/v1/samples", json=submission("CP-26-0301"))
    client.post("/v1/lab-results", json={"csv": "sample_id,reported_at\nCP-26-0301,2026-10-02\n"})
    response = client.post("/v1/samples/CP-26-0301/dispatch", json={"lab_batch": "LAB-X"})
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "invalid_transition"


def test_reconciliation_report_and_sites(client: TestClient) -> None:
    rng = np.random.default_rng(3)
    first = _coal_samples(client, 10, 400, rng)
    client.post("/v1/lab-results", json={"csv": _lab_csv(first, rng, date(2026, 9, 1))})
    second = _coal_samples(client, 10, 500, rng)
    client.post("/v1/lab-results", json={"csv": _lab_csv(second, rng, date(2026, 10, 1))})
    report = client.get("/v1/reconciliation", params={"site_id": "test-site"}).json()
    assert report["pairs"] == 10
    assert report["drift"]["status"] in {"ok", "drift"}
    assert report["drift"]["count"] == 10
    assert [calibration["version"] for calibration in report["calibrations"]] == [1, 2]
    assert report["calibrations"][1]["pairs"] == 20
    assert report["field_bias"]["pairs"] == 20
    sites = client.get("/v1/sites").json()
    assert sites == [{"site_id": "test-site", "samples": 20, "assayed": 20, "calibration_version": 2}]
