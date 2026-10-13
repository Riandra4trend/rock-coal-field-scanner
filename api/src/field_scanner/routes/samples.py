"""Samples: the app's sync target, the sample list and detail, photos, and dispatch to the lab."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response
from fastapi.responses import FileResponse

from field_scanner.errors import NotFound
from field_scanner.schemas import (
    SAMPLE_ID_PATTERN,
    SITE_ID_PATTERN,
    DispatchRequest,
    SampleList,
    SampleSubmission,
    SampleView,
)
from field_scanner.services.custody import dispatch
from field_scanner.services.intake import EXTENSIONS, submit_sample
from field_scanner.services.views import build_summary, build_view
from field_scanner.state import AppState, get_state
from field_scanner.store.records import get_sample, list_samples

router = APIRouter(prefix="/v1/samples", tags=["samples"])
State = Annotated[AppState, Depends(get_state)]
SampleId = Annotated[str, Path(pattern=SAMPLE_ID_PATTERN)]


@router.post("", status_code=201)
def create_sample(submission: SampleSubmission, response: Response, state: State) -> SampleView:
    view, created = submit_sample(state.intake, submission, datetime.now(UTC))
    if not created:
        response.status_code = 200
    return view


@router.get("")
def read_samples(
    state: State,
    site_id: Annotated[str | None, Query(pattern=SITE_ID_PATTERN)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
) -> SampleList:
    with state.database.transaction() as connection:
        records = list_samples(connection, site_id, limit)
    items = [build_summary(record) for record in records]
    return SampleList(items=items, count=len(items))


@router.get("/{sample_id}")
def read_sample(sample_id: SampleId, state: State) -> SampleView:
    with state.database.transaction() as connection:
        record = get_sample(connection, sample_id)
        if record is None:
            raise NotFound()
        return build_view(connection, record)


@router.get("/{sample_id}/photo", response_class=FileResponse)
def read_photo(sample_id: SampleId, state: State) -> FileResponse:
    with state.database.transaction() as connection:
        record = get_sample(connection, sample_id)
    if record is None or record.photo_sha256 is None or record.photo_media_type is None:
        raise NotFound()
    path = state.settings.photo_dir / f"{record.photo_sha256}.{EXTENSIONS[record.photo_media_type]}"
    if not path.exists():
        raise NotFound()
    return FileResponse(
        path, media_type=record.photo_media_type, headers={"Cache-Control": "private, max-age=86400"}
    )


@router.post("/{sample_id}/dispatch")
def dispatch_sample(sample_id: SampleId, request: DispatchRequest, state: State) -> SampleView:
    return dispatch(state.database, sample_id, request, datetime.now(UTC))
