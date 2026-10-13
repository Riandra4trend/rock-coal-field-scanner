import json
import logging
import shutil
from datetime import date
from pathlib import Path

import pytest

from field_scanner.demo.seed import Seeder
from field_scanner.logs import JsonLineFormatter, bind_request_id, reset_request_id
from field_scanner.services.reconciliation import binomial_cdf, reconcile
from field_scanner.settings import Settings
from field_scanner.store.db import Database
from field_scanner.vision.bundle import BundleError, load_bundle
from support import REPOSITORY

MODEL_DIR = REPOSITORY / "models" / "rock-texture"


def test_log_lines_are_json_with_version_request_id_and_redaction() -> None:
    record = logging.LogRecord(
        "field_scanner.test", logging.INFO, __file__, 1, "synced for rina@example.co.id", None, None
    )
    record.__dict__.update(
        {"captured_by": "Rina Kartika", "latitude": -0.95, "token": "abc", "sample_id": "CP-26-0001"}
    )
    token = bind_request_id("req-12345678")
    try:
        line = json.loads(JsonLineFormatter("0.1.0", "test").format(record))
    finally:
        reset_request_id(token)
    assert line["version"] == "0.1.0" and line["request_id"] == "req-12345678"
    assert line["captured_by"] == "***" and line["latitude"] == "***" and line["token"] == "***"
    assert line["sample_id"] == "CP-26-0001"
    assert "example.co.id" not in line["msg"]


def test_bundle_refuses_a_tampered_model(tmp_path: Path) -> None:
    copy = tmp_path / "bundle"
    shutil.copytree(MODEL_DIR, copy)
    onnx = copy / "rock-texture.onnx"
    onnx.write_bytes(onnx.read_bytes() + b"\x00")
    with pytest.raises(BundleError, match="SHA-256"):
        load_bundle(copy)


def test_bundle_has_thresholds_for_the_shipped_levels() -> None:
    bundle = load_bundle(MODEL_DIR)
    assert bundle.thresholds_for(0.9).alpha == pytest.approx(0.1)
    with pytest.raises(BundleError):
        bundle.thresholds_for(0.85)


def test_binomial_tail() -> None:
    assert binomial_cdf(10, 10, 0.9) == pytest.approx(1.0)
    assert binomial_cdf(5, 10, 0.9) == pytest.approx(0.0016349374, rel=1e-6)


def test_demo_seed_tells_the_drift_story(tmp_path: Path) -> None:
    settings = Settings(data_dir=tmp_path, log_level="warning")
    summary = Seeder(settings, date(2026, 10, 13)).run()
    versions = [entry["calibration_versions"] for entry in summary["lab_imports"]]
    assert versions[:3] == [{"demo-coal-pit": 1}, {"demo-coal-pit": 2}, {"demo-coal-pit": 3}]
    with Database(settings.database).transaction() as connection:
        report = reconcile(connection, "demo-coal-pit", 0.9, 0.9)
    assert report.drift.status == "drift"
    by_batch = {row.lab_batch for row in report.residuals}
    assert by_batch == {"LAB-2609-B", "LAB-2610-C"}
    assert report.field_bias.total_moisture is not None and report.field_bias.total_moisture > 0
    pending = Path(summary["pending_lab_csv"]).read_text(encoding="utf-8").splitlines()
    assert pending[0].startswith("sample_id,reported_at") and len(pending) == 7
    assert all(",LAB-2610-D," in line for line in pending[1:])
