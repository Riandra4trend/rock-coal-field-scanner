"""Lab results in, reconciliation and calibration history out, and the list of sites with data."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

from field_scanner.reconciliation_schema import ReconciliationReport
from field_scanner.schemas import SITE_ID_PATTERN
from field_scanner.services.lab_import import LabImportResult, import_lab_results
from field_scanner.services.reconciliation import reconcile
from field_scanner.state import AppState, get_state

router = APIRouter(prefix="/v1", tags=["lab"])
State = Annotated[AppState, Depends(get_state)]
SiteId = Annotated[str, Query(pattern=SITE_ID_PATTERN)]


class LabImportRequest(BaseModel):
    csv: str = Field(min_length=1, max_length=500_000)


class SiteOut(BaseModel):
    site_id: str
    samples: int
    assayed: int
    calibration_version: int | None


@router.post("/lab-results")
def import_results(request: LabImportRequest, state: State) -> LabImportResult:
    return import_lab_results(state.database, state.settings, request.csv, datetime.now(UTC))


@router.get("/reconciliation")
def reconciliation(site_id: SiteId, state: State) -> ReconciliationReport:
    settings = state.settings
    with state.database.transaction() as connection:
        return reconcile(connection, site_id, settings.prediction_level, settings.target_coverage)


@router.get("/sites")
def sites(state: State) -> list[SiteOut]:
    with state.database.transaction() as connection:
        rows = connection.execute(
            "SELECT site_id, COUNT(*) AS samples, SUM(status = 'assayed') AS assayed, "
            "(SELECT MAX(version) FROM calibrations WHERE calibrations.site_id = samples.site_id) AS version "
            "FROM samples GROUP BY site_id ORDER BY site_id"
        ).fetchall()
    return [
        SiteOut(
            site_id=row["site_id"],
            samples=row["samples"],
            assayed=row["assayed"] or 0,
            calibration_version=row["version"],
        )
        for row in rows
    ]
