import uuid

from fastapi.testclient import TestClient

from support import PXRF, photo, submission


def test_health_reports_version_and_model(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["version"] == "0.1.0"
    assert body["model"]["trained_on"] == "synthetic textures"
    assert response.headers["X-Request-ID"]


def test_sync_screens_the_photo_and_keeps_custody(client: TestClient) -> None:
    response = client.post("/v1/samples", json=submission("CP-26-0001"))
    assert response.status_code == 201
    body = response.json()
    assert body["disclaimer"] == "Indicative screening, not an assay."
    rock = body["rock"]
    assert rock["prediction_set"] and rock["prediction_set"][0] == rock["top_class"]
    assert abs(sum(score["probability"] for score in rock["scores"]) - 1.0) < 0.01
    assert rock["target_coverage"] == 0.9 and rock["conformal_mode"] == "class_conditional"
    assert [event["event"] for event in body["custody"]] == ["captured", "synced"]
    image = client.get(body["photo_url"])
    assert image.status_code == 200 and image.headers["content-type"] == "image/jpeg"


def test_retry_is_idempotent_and_a_reused_label_conflicts(client: TestClient) -> None:
    first = client.post("/v1/samples", json=submission("CP-26-0002"))
    retry = client.post("/v1/samples", json=submission("CP-26-0002"))
    assert retry.status_code == 200
    assert retry.json()["received_at"] == first.json()["received_at"]
    other = submission("CP-26-0002", client_capture_id=str(uuid.uuid4()))
    conflict = client.post("/v1/samples", json=other, headers={"X-Request-ID": "trace-12345678"})
    assert conflict.status_code == 409
    error = conflict.json()["error"]
    assert error["code"] == "sample_conflict"
    assert error["request_id"] == "trace-12345678" == conflict.headers["X-Request-ID"]


def test_validation_errors_use_the_envelope(client: TestClient) -> None:
    response = client.post("/v1/samples", json=submission("bad id!"))
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["details"][0]["loc"][-1] == "sample_id"


def test_unreadable_photo_is_refused_with_its_own_code(client: TestClient) -> None:
    body = submission(
        "CP-26-0003", photo={"media_type": "image/jpeg", "data_base64": "bm90IGFuIGltYWdlIGF0IGFsbA=="}
    )
    response = client.post("/v1/samples", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "unreadable_photo"


def test_pxrf_upload_produces_flags_and_bad_files_are_refused(client: TestClient) -> None:
    text = (PXRF / "quartz-vein-shots.csv").read_text(encoding="utf-8").replace("QV-26-0031", "PS-26-0001")
    body = submission("PS-26-0001", photo=photo("quartz_vein-1.jpg"), pxrf_csv=text)
    view = client.post("/v1/samples", json=body).json()
    gold = next(flag for flag in view["xrf"]["flags"] if flag["element"] == "Au")
    assert gold["level"] == "indicative"
    assert view["xrf"]["recommendations"][0].startswith("Gold detected")
    bad = client.post("/v1/samples", json=submission("PS-26-0002", pxrf_csv="element,unit\nCu,ppm\n"))
    assert bad.status_code == 422


def test_list_detail_dispatch_and_not_found(client: TestClient) -> None:
    client.post("/v1/samples", json=submission("CP-26-0004"))
    listing = client.get("/v1/samples", params={"site_id": "test-site"}).json()
    assert listing["count"] == 1 and listing["items"][0]["sample_id"] == "CP-26-0004"
    sent = client.post(
        "/v1/samples/CP-26-0004/dispatch", json={"lab_batch": "LAB-TEST-1", "actor": "Agus Prasetyo"}
    )
    assert sent.status_code == 200
    assert sent.json()["status"] == "dispatched"
    assert sent.json()["custody"][-1]["detail"] == "LAB-TEST-1"
    missing = client.get("/v1/samples/ZZ-00-0000")
    assert missing.status_code == 404 and missing.json()["error"]["code"] == "not_found"


def test_unexpected_errors_never_leak_their_text(client: TestClient, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    def explode(*_: object) -> None:
        raise RuntimeError("database password is hunter2")

    monkeypatch.setattr("field_scanner.routes.samples.list_samples", explode)
    response = client.get("/v1/samples")
    assert response.status_code == 500
    error = response.json()["error"]
    assert error["code"] == "internal_error"
    assert "hunter2" not in response.text
    assert error["request_id"] == response.headers["X-Request-ID"]
