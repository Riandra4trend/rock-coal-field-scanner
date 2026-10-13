"""Versioned site calibrations. A refit never overwrites: every version stays, so drift can be traced."""

from __future__ import annotations

import json
import sqlite3
from dataclasses import dataclass
from typing import Any

from field_scanner.coal.calibration import LinearCalibration


@dataclass(frozen=True)
class CalibrationVersion:
    version: int
    site_id: str
    fitted_at: str
    trigger: str
    model: LinearCalibration
    holdout: dict[str, Any]


def _version(row: sqlite3.Row) -> CalibrationVersion:
    return CalibrationVersion(
        version=int(row["version"]),
        site_id=row["site_id"],
        fitted_at=row["fitted_at"],
        trigger=row["trigger"],
        model=LinearCalibration.from_json(json.loads(row["model_json"])),
        holdout=json.loads(row["holdout_json"]),
    )


def insert_calibration(
    connection: sqlite3.Connection,
    site_id: str,
    fitted_at: str,
    trigger: str,
    model: LinearCalibration,
    holdout: dict[str, Any],
) -> int:
    cursor = connection.execute(
        "INSERT INTO calibrations (site_id, fitted_at, trigger, model_json, holdout_json) "
        "VALUES (?, ?, ?, ?, ?)",
        (site_id, fitted_at, trigger, json.dumps(model.to_json()), json.dumps(holdout)),
    )
    return int(cursor.lastrowid or 0)


def latest_calibration(connection: sqlite3.Connection, site_id: str) -> CalibrationVersion | None:
    row = connection.execute(
        "SELECT * FROM calibrations WHERE site_id = ? ORDER BY version DESC LIMIT 1", (site_id,)
    ).fetchone()
    return _version(row) if row else None


def calibration_history(connection: sqlite3.Connection, site_id: str) -> list[CalibrationVersion]:
    rows = connection.execute(
        "SELECT * FROM calibrations WHERE site_id = ? ORDER BY version", (site_id,)
    ).fetchall()
    return [_version(row) for row in rows]
