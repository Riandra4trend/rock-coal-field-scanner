"""Sample intake: the sync target of the app's offline queue.

Sync is idempotent on the client's capture ID: a retry of the same capture returns the stored result,
while a different capture reusing a sample ID is refused with 409, because two bags must never share a
label. The photo is screened, stored by content hash, and every step lands on the chain of custody.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import logging
import sqlite3
from dataclasses import dataclass, field
from datetime import UTC, datetime

from field_scanner.coal.estimator import estimate
from field_scanner.errors import PayloadTooLarge, SampleConflict, UnreadablePhoto, ValidationFailed
from field_scanner.messages import XRF_MESSAGES
from field_scanner.schemas import CustodyEvent, PhotoIn, SampleStatus, SampleSubmission, SampleView
from field_scanner.services.site import current_calibration, site_profile
from field_scanner.services.views import build_view
from field_scanner.settings import Settings
from field_scanner.store.db import Database
from field_scanner.store.records import (
    CustodyRecord,
    SampleRecord,
    add_custody,
    get_sample,
    insert_readings,
    insert_sample,
)
from field_scanner.vision.bundle import ModelBundle
from field_scanner.vision.screening import RockScreening, screen_photo
from field_scanner.xrf.flags import XrfSummary, summarise
from field_scanner.xrf.parser import XrfReading, parse_xrf_csv
from field_scanner.xrf.thresholds import DEFAULT_RULES, ElementRule

log = logging.getLogger(__name__)
EXTENSIONS = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}


@dataclass(frozen=True)
class IntakeContext:
    database: Database
    settings: Settings
    bundle: ModelBundle
    xrf_rules: dict[str, ElementRule] = field(default_factory=lambda: DEFAULT_RULES)


def decode_photo(photo: PhotoIn, limit: int) -> bytes:
    try:
        data = base64.b64decode(photo.data_base64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise UnreadablePhoto() from exc
    if len(data) > limit:
        raise PayloadTooLarge()
    return data


def _screen(context: IntakeContext, photo: PhotoIn) -> tuple[RockScreening, str]:
    data = decode_photo(photo, context.settings.max_photo_bytes)
    screening = screen_photo(data, context.bundle, context.settings.target_coverage)
    digest = hashlib.sha256(data).hexdigest()
    path = context.settings.photo_dir / f"{digest}.{EXTENSIONS[photo.media_type]}"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return screening, digest


def _pxrf(
    submission: SampleSubmission, rules: dict[str, ElementRule]
) -> tuple[XrfSummary | None, list[XrfReading]]:
    if not submission.pxrf_csv:
        return None, []
    parsed = parse_xrf_csv(submission.pxrf_csv, submission.sample_id)
    if not parsed.readings:
        details = [
            {"loc": ["pxrf_csv", f"row {issue.row}", issue.column], "msg": issue.message}
            for issue in parsed.issues
        ]
        raise ValidationFailed(XRF_MESSAGES.EMPTY, details=details)
    if parsed.issues:
        log.warning(
            "pxrf rows skipped", extra={"sample_id": submission.sample_id, "skipped": len(parsed.issues)}
        )
    return summarise(parsed.readings, rules), parsed.readings


def _existing(connection: sqlite3.Connection, submission: SampleSubmission) -> SampleView | None:
    existing = get_sample(connection, submission.sample_id)
    if existing is None:
        return None
    if existing.client_capture_id != str(submission.client_capture_id):
        raise SampleConflict()
    return build_view(connection, existing)


def submit_sample(
    context: IntakeContext, submission: SampleSubmission, received_at: datetime
) -> tuple[SampleView, bool]:
    """Store and screen a capture. Returns the view and whether it was created (False for a replay)."""
    with context.database.transaction() as connection:
        replay = _existing(connection, submission)
    if replay is not None:
        return replay, False
    rock, digest = _screen(context, submission.photo) if submission.photo else (None, None)
    xrf, readings = _pxrf(submission, context.xrf_rules)
    try:
        return _store(context, submission, received_at, rock, digest, xrf, readings), True
    except sqlite3.IntegrityError:
        with context.database.transaction() as connection:
            replay = _existing(connection, submission)
        if replay is None:
            raise SampleConflict() from None
        return replay, False


def _store(
    context: IntakeContext,
    submission: SampleSubmission,
    received_at: datetime,
    rock: RockScreening | None,
    digest: str | None,
    xrf: XrfSummary | None,
    readings: list[XrfReading],
) -> SampleView:
    settings = context.settings
    with context.database.transaction() as connection:
        coal = None
        if submission.field_proximate is not None:
            calibration = current_calibration(connection, submission.site_id)
            profile = site_profile(connection, submission.site_id)
            coal = estimate(
                submission.field_proximate,
                calibration,
                profile,
                settings.prediction_level,
                settings.min_calibration_pairs,
            )
        location = submission.location
        record = SampleRecord(
            sample_id=submission.sample_id,
            client_capture_id=str(submission.client_capture_id),
            site_id=submission.site_id,
            pit_block=submission.pit_block,
            captured_at=submission.captured_at.astimezone(UTC).isoformat(),
            received_at=received_at.astimezone(UTC).isoformat(),
            captured_by=submission.captured_by,
            latitude=location.latitude if location else None,
            longitude=location.longitude if location else None,
            gps_accuracy_m=location.accuracy_m if location else None,
            notes=submission.notes,
            photo_sha256=digest,
            photo_media_type=submission.photo.media_type if submission.photo else None,
            field_json=submission.field_proximate.model_dump_json() if submission.field_proximate else None,
            rock_json=rock.model_dump_json() if rock else None,
            coal_json=coal.model_dump_json() if coal else None,
            xrf_json=xrf.model_dump_json() if xrf else None,
            status=SampleStatus.SCREENED.value,
            lab_batch=None,
        )
        insert_sample(connection, record)
        insert_readings(connection, record.sample_id, readings)
        add_custody(
            connection,
            CustodyRecord(
                record.sample_id, CustodyEvent.CAPTURED, record.captured_at, submission.captured_by, None
            ),
        )
        add_custody(
            connection, CustodyRecord(record.sample_id, CustodyEvent.SYNCED, record.received_at, None, None)
        )
        return build_view(connection, record)
