"""Row-level repositories. Each function takes an open connection, so a service decides the transaction."""

from __future__ import annotations

import sqlite3
from dataclasses import astuple, dataclass, fields

from field_scanner.xrf.parser import XrfReading


@dataclass(frozen=True)
class SampleRecord:
    sample_id: str
    client_capture_id: str
    site_id: str
    pit_block: str | None
    captured_at: str
    received_at: str
    captured_by: str | None
    latitude: float | None
    longitude: float | None
    gps_accuracy_m: float | None
    notes: str | None
    photo_sha256: str | None
    photo_media_type: str | None
    field_json: str | None
    rock_json: str | None
    coal_json: str | None
    xrf_json: str | None
    status: str
    lab_batch: str | None


SAMPLE_COLUMNS = tuple(field.name for field in fields(SampleRecord))


@dataclass(frozen=True)
class LabRecord:
    sample_id: str
    lab_batch: str | None
    lab_name: str | None
    reported_at: str
    imported_at: str
    payload_json: str


@dataclass(frozen=True)
class CustodyRecord:
    sample_id: str
    event: str
    at: str
    actor: str | None
    detail: str | None


def _sample(row: sqlite3.Row) -> SampleRecord:
    return SampleRecord(**{name: row[name] for name in SAMPLE_COLUMNS})


def insert_sample(connection: sqlite3.Connection, record: SampleRecord) -> None:
    placeholders = ", ".join("?" for _ in SAMPLE_COLUMNS)
    connection.execute(
        f"INSERT INTO samples ({', '.join(SAMPLE_COLUMNS)}) VALUES ({placeholders})", astuple(record)
    )


def get_sample(connection: sqlite3.Connection, sample_id: str) -> SampleRecord | None:
    row = connection.execute("SELECT * FROM samples WHERE sample_id = ?", (sample_id,)).fetchone()
    return _sample(row) if row else None


def list_samples(connection: sqlite3.Connection, site_id: str | None, limit: int) -> list[SampleRecord]:
    query = "SELECT * FROM samples"
    parameters: tuple[object, ...] = ()
    if site_id:
        query += " WHERE site_id = ?"
        parameters = (site_id,)
    rows = connection.execute(query + " ORDER BY captured_at DESC LIMIT ?", (*parameters, limit)).fetchall()
    return [_sample(row) for row in rows]


def site_samples(connection: sqlite3.Connection, site_id: str) -> list[SampleRecord]:
    rows = connection.execute(
        "SELECT * FROM samples WHERE site_id = ? ORDER BY captured_at", (site_id,)
    ).fetchall()
    return [_sample(row) for row in rows]


def set_status(connection: sqlite3.Connection, sample_id: str, status: str, lab_batch: str | None) -> None:
    connection.execute(
        "UPDATE samples SET status = ?, lab_batch = COALESCE(?, lab_batch) WHERE sample_id = ?",
        (status, lab_batch, sample_id),
    )


def insert_readings(connection: sqlite3.Connection, sample_id: str, readings: list[XrfReading]) -> None:
    connection.executemany(
        "INSERT INTO xrf_readings "
        "(sample_id, reading_id, element, value_ppm, error_ppm, lod_ppm, below_lod, surface) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                sample_id,
                r.reading_id,
                r.element,
                r.value_ppm,
                r.error_ppm,
                r.lod_ppm,
                int(r.below_lod),
                r.surface.value,
            )
            for r in readings
        ],
    )


def upsert_lab(connection: sqlite3.Connection, record: LabRecord) -> bool:
    """Insert or replace the lab result of a sample; True when it replaced an earlier one."""
    existed = connection.execute(
        "SELECT 1 FROM lab_results WHERE sample_id = ?", (record.sample_id,)
    ).fetchone()
    connection.execute(
        "INSERT OR REPLACE INTO lab_results "
        "(sample_id, lab_batch, lab_name, reported_at, imported_at, payload_json) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        astuple(record),
    )
    return existed is not None


def get_lab(connection: sqlite3.Connection, sample_id: str) -> LabRecord | None:
    row = connection.execute("SELECT * FROM lab_results WHERE sample_id = ?", (sample_id,)).fetchone()
    return LabRecord(**{name: row[name] for name in row.keys()}) if row else None  # noqa: SIM118


def site_lab_results(connection: sqlite3.Connection, site_id: str) -> list[LabRecord]:
    rows = connection.execute(
        "SELECT lab_results.* FROM lab_results JOIN samples USING (sample_id) WHERE samples.site_id = ? "
        "ORDER BY lab_results.reported_at, lab_results.sample_id",
        (site_id,),
    ).fetchall()
    return [LabRecord(**{name: row[name] for name in row.keys()}) for row in rows]  # noqa: SIM118


def add_custody(connection: sqlite3.Connection, record: CustodyRecord) -> None:
    connection.execute(
        "INSERT INTO custody_events (sample_id, event, at, actor, detail) VALUES (?, ?, ?, ?, ?)",
        astuple(record),
    )


def custody_for(connection: sqlite3.Connection, sample_id: str) -> list[CustodyRecord]:
    rows = connection.execute(
        "SELECT sample_id, event, at, actor, detail FROM custody_events WHERE sample_id = ? ORDER BY at, id",
        (sample_id,),
    ).fetchall()
    return [CustodyRecord(**{name: row[name] for name in row.keys()}) for row in rows]  # noqa: SIM118
