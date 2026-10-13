"""Chain of custody: sending a screened sample to the lab under a batch number."""

from __future__ import annotations

from datetime import UTC, datetime

from field_scanner.errors import InvalidTransition, NotFound
from field_scanner.schemas import CustodyEvent, DispatchRequest, SampleStatus, SampleView
from field_scanner.services.views import build_view
from field_scanner.store.db import Database
from field_scanner.store.records import CustodyRecord, add_custody, get_sample, set_status


def dispatch(database: Database, sample_id: str, request: DispatchRequest, at: datetime) -> SampleView:
    with database.transaction() as connection:
        sample = get_sample(connection, sample_id)
        if sample is None:
            raise NotFound()
        if sample.status == SampleStatus.ASSAYED.value:
            raise InvalidTransition()
        set_status(connection, sample_id, SampleStatus.DISPATCHED.value, request.lab_batch)
        add_custody(
            connection,
            CustodyRecord(
                sample_id,
                CustodyEvent.DISPATCHED,
                at.astimezone(UTC).isoformat(),
                request.actor,
                request.lab_batch,
            ),
        )
        updated = get_sample(connection, sample_id)
        assert updated is not None
        return build_view(connection, updated)
