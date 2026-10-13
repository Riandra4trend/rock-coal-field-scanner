"""Import laboratory results by sample ID, close the chain of custody, and refit each touched site.

Rows are validated one by one; a bad row is reported with its row number and the rest still import. A
sample's newer result replaces the older one, and every import refits the calibration as a new version.
"""

from __future__ import annotations

import csv
import io
from dataclasses import dataclass
from datetime import UTC, datetime

from pydantic import BaseModel, ValidationError

from field_scanner.lab_schema import LabRow
from field_scanner.messages import LAB_MESSAGES
from field_scanner.schemas import CustodyEvent, SampleStatus
from field_scanner.services.site import refit
from field_scanner.settings import Settings
from field_scanner.store.db import Database
from field_scanner.store.records import (
    CustodyRecord,
    LabRecord,
    add_custody,
    get_sample,
    set_status,
    upsert_lab,
)
from field_scanner.textutil import BYTE_ORDER_MARK

TRIGGER = "lab_import"
REQUIRED_COLUMNS = ("sample_id", "reported_at")


class LabIssue(BaseModel):
    row: int
    column: str
    message: str


class LabImportResult(BaseModel):
    imported: int
    updated: int
    issues: list[LabIssue]
    calibration_versions: dict[str, int | None]


@dataclass(frozen=True)
class ParsedRow:
    row: int
    lab: LabRow


def _issues_from(error: ValidationError, row: int) -> list[LabIssue]:
    issues = []
    for detail in error.errors():
        column = str(detail["loc"][0]) if detail["loc"] else "row"
        message = LAB_MESSAGES.BAD_DATE if column == "reported_at" else LAB_MESSAGES.NOT_A_NUMBER
        if column == "lithology":
            message = LAB_MESSAGES.UNKNOWN_LITHOLOGY
        issues.append(LabIssue(row=row, column=column, message=message))
    return issues


def parse_lab_csv(text: str) -> tuple[list[ParsedRow], list[LabIssue]]:
    reader = csv.DictReader(io.StringIO(text.lstrip(BYTE_ORDER_MARK)))
    header = [name.strip().lower() for name in reader.fieldnames or []]
    missing = [column for column in REQUIRED_COLUMNS if column not in header]
    if missing:
        return [], [LabIssue(row=1, column=column, message=LAB_MESSAGES.MISSING_COLUMN) for column in missing]
    rows: list[ParsedRow] = []
    issues: list[LabIssue] = []
    seen: set[str] = set()
    for number, raw in enumerate(reader, start=2):
        values = {
            key.strip().lower(): value.strip()
            for key, value in raw.items()
            if key and value and value.strip()
        }
        try:
            lab = LabRow.model_validate(values)
        except ValidationError as error:
            issues.extend(_issues_from(error, number))
            continue
        if lab.sample_id in seen:
            issues.append(LabIssue(row=number, column="sample_id", message=LAB_MESSAGES.DUPLICATE_ROW))
            continue
        seen.add(lab.sample_id)
        rows.append(ParsedRow(number, lab))
    return rows, issues


def import_lab_results(
    database: Database, settings: Settings, text: str, imported_at: datetime
) -> LabImportResult:
    rows, issues = parse_lab_csv(text)
    imported = updated = 0
    sites: set[str] = set()
    with database.transaction() as connection:
        for parsed in rows:
            lab = parsed.lab
            sample = get_sample(connection, lab.sample_id)
            if sample is None:
                issues.append(
                    LabIssue(row=parsed.row, column="sample_id", message=LAB_MESSAGES.UNKNOWN_SAMPLE)
                )
                continue
            received = imported_at.astimezone(UTC).isoformat()
            record = LabRecord(
                lab.sample_id,
                lab.lab_batch,
                lab.lab_name,
                lab.reported_at.isoformat(),
                received,
                lab.model_dump_json(),
            )
            replaced = upsert_lab(connection, record)
            updated += replaced
            imported += not replaced
            set_status(connection, lab.sample_id, SampleStatus.ASSAYED.value, lab.lab_batch)
            event = CustodyRecord(
                lab.sample_id, CustodyEvent.ASSAY_REPORTED, received, lab.lab_name, lab.lab_batch
            )
            add_custody(connection, event)
            sites.add(sample.site_id)
        versions = {
            site: refit(
                connection,
                site,
                imported_at.astimezone(UTC).isoformat(),
                TRIGGER,
                settings.prediction_level,
                settings.min_calibration_pairs,
            )
            for site in sorted(sites)
        }
    return LabImportResult(
        imported=imported,
        updated=updated,
        issues=sorted(issues, key=lambda issue: issue.row),
        calibration_versions=versions,
    )
