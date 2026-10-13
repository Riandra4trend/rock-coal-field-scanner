"""SQLite storage with forward-only migrations. One short-lived connection per unit of work."""

from __future__ import annotations

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

MIGRATIONS: tuple[str, ...] = (
    """
    CREATE TABLE samples (
        sample_id TEXT PRIMARY KEY,
        client_capture_id TEXT NOT NULL UNIQUE,
        site_id TEXT NOT NULL,
        pit_block TEXT,
        captured_at TEXT NOT NULL,
        received_at TEXT NOT NULL,
        captured_by TEXT,
        latitude REAL,
        longitude REAL,
        gps_accuracy_m REAL,
        notes TEXT,
        photo_sha256 TEXT,
        photo_media_type TEXT,
        field_json TEXT,
        rock_json TEXT,
        coal_json TEXT,
        xrf_json TEXT,
        status TEXT NOT NULL,
        lab_batch TEXT
    );
    CREATE INDEX samples_site_captured ON samples (site_id, captured_at);
    CREATE TABLE xrf_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sample_id TEXT NOT NULL REFERENCES samples (sample_id),
        reading_id TEXT,
        element TEXT NOT NULL,
        value_ppm REAL,
        error_ppm REAL,
        lod_ppm REAL,
        below_lod INTEGER NOT NULL,
        surface TEXT NOT NULL
    );
    CREATE TABLE lab_results (
        sample_id TEXT PRIMARY KEY REFERENCES samples (sample_id),
        lab_batch TEXT,
        lab_name TEXT,
        reported_at TEXT NOT NULL,
        imported_at TEXT NOT NULL,
        payload_json TEXT NOT NULL
    );
    CREATE TABLE calibrations (
        version INTEGER PRIMARY KEY AUTOINCREMENT,
        site_id TEXT NOT NULL,
        fitted_at TEXT NOT NULL,
        trigger TEXT NOT NULL,
        model_json TEXT NOT NULL,
        holdout_json TEXT NOT NULL
    );
    CREATE TABLE custody_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sample_id TEXT NOT NULL REFERENCES samples (sample_id),
        event TEXT NOT NULL,
        at TEXT NOT NULL,
        actor TEXT,
        detail TEXT
    );
    CREATE INDEX custody_sample ON custody_events (sample_id, at);
    """,
)


class Database:
    def __init__(self, path: Path) -> None:
        self.path = path

    def connect(self) -> sqlite3.Connection:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self.path, timeout=10.0)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    @contextmanager
    def transaction(self) -> Iterator[sqlite3.Connection]:
        connection = self.connect()
        try:
            yield connection
            connection.commit()
        except BaseException:
            connection.rollback()
            raise
        finally:
            connection.close()

    def migrate(self) -> int:
        with self.transaction() as connection:
            connection.execute("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)")
            row = connection.execute("SELECT MAX(version) AS version FROM schema_version").fetchone()
            current = int(row["version"] or 0)
            for number, script in enumerate(MIGRATIONS, start=1):
                if number > current:
                    connection.executescript(script)
                    connection.execute("INSERT INTO schema_version (version) VALUES (?)", (number,))
            return len(MIGRATIONS)

    def ping(self) -> bool:
        try:
            with self.transaction() as connection:
                connection.execute("SELECT 1").fetchone()
        except sqlite3.Error:
            return False
        return True
