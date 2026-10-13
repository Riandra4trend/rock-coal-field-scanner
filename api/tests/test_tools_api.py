from pathlib import Path

from fastapi.testclient import TestClient

from field_scanner.app import create_app
from field_scanner.settings import Settings
from support import PXRF, photo


def test_screen_photo_without_storing_anything(client: TestClient) -> None:
    response = client.post("/v1/screen/photo", json={"photo": photo("laterite-2.jpg")})
    assert response.status_code == 200
    body = response.json()
    assert "laterite" in body["prediction_set"]
    assert body["unfamiliar_photo"] is False
    assert any("synthetic" in note for note in body["notes"])


def test_coal_convert_between_bases_and_units(client: TestClient) -> None:
    body = {
        "value_kcal_per_kg": 6000,
        "source": "ad",
        "target": "ar",
        "total_moisture": 30,
        "air_dried_moisture": 15,
    }
    result = client.post("/v1/coal/convert", json=body).json()
    assert abs(result["kcal_per_kg"] - 6000 * 70 / 85) < 1e-6
    assert abs(result["btu_per_lb"] - result["kcal_per_kg"] * 1.8) < 1e-6
    missing = client.post("/v1/coal/convert", json={"value_kcal_per_kg": 6000, "source": "ar", "target": "d"})
    assert missing.status_code == 422
    assert missing.json()["error"]["details"][0]["loc"] == ["total_moisture"]


def test_coal_rank_endpoint(client: TestClient) -> None:
    body = {
        "moisture": 24.0,
        "ash": 4.0,
        "fixed_carbon": 38.0,
        "sulfur": 0.4,
        "gross_kcal_per_kg": 5700,
        "agglomerating": False,
    }
    result = client.post("/v1/coal/rank", json=body).json()
    assert result["groups"] == ["subbituminous_a"]
    assert 10_500 <= result["moist_mmf_btu_per_lb"] < 11_500


def test_coal_estimate_without_calibration_says_why(client: TestClient) -> None:
    field = {"basis": "ar", "total_moisture": 27.0, "ash": 4.4, "volatile_matter": 31.0}
    result = client.post("/v1/coal/estimate", json={"site_id": "test-site", "field": field}).json()
    assert result["gar_kcal_per_kg"] is None
    assert "at least 8" in result["unavailable_reason"]


def test_xrf_parse_endpoint(client: TestClient) -> None:
    text = (PXRF / "laterite-semicolon.csv").read_text(encoding="utf-8")
    result = client.post("/v1/xrf/parse", json={"csv": text}).json()
    assert len(result["readings"]) == 7
    nickel = next(flag for flag in result["summary"]["flags"] if flag["element"] == "Ni")
    assert nickel["level"] == "strong"


def test_site_thresholds_from_settings_change_the_flags(tmp_path: Path) -> None:
    config = tmp_path / "thresholds.json"
    config.write_text('{"Ni": 20000}', encoding="utf-8")
    settings = Settings(data_dir=tmp_path, log_level="warning", xrf_thresholds=config)
    text = (PXRF / "laterite-semicolon.csv").read_text(encoding="utf-8")
    with TestClient(create_app(settings)) as client:
        result = client.post("/v1/xrf/parse", json={"csv": text}).json()
    nickel = next(flag for flag in result["summary"]["flags"] if flag["element"] == "Ni")
    assert nickel["threshold_ppm"] == 20000
    assert nickel["level"] == "background"


def test_a_photo_no_class_passes_says_so(client: TestClient) -> None:
    body = client.post("/v1/screen/photo", json={"photo": photo("quartz_vein-5.jpg")}).json()
    assert body["no_class_passed"] is True
    assert body["prediction_set"] == [body["top_class"]] == ["quartz_vein"]
    assert body["notes"][0].startswith("No class passed its threshold")
    clear = client.post("/v1/screen/photo", json={"photo": photo("laterite-2.jpg")}).json()
    assert clear["no_class_passed"] is False
