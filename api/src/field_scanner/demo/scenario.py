"""Synthetic captures and lab reports for the demo seed: coal from two seams and a mineral prospect.

Everything here is invented: sample IDs, people, positions, field values, pXRF shots and assays. Photos
come from fixtures/demo-photos (rendered by ml/), matched to the sample's synthetic class.
"""

from __future__ import annotations

import base64
import csv
import io
import uuid
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

import numpy as np

from field_scanner.demo.coal_truth import CoalTruth, draw_truth, field_reading, lab_reading
from field_scanner.demo.people import LAB_NAME, SAMPLERS, DemoSite
from field_scanner.schemas import GeoPoint, PhotoIn, SampleSubmission
from scanner_core.classes import RockClass

WIB = timezone(timedelta(hours=7))
NAMESPACE = uuid.UUID("6f1c2b1e-3c55-4c1a-9f0e-2a7d9b1e5c11")
LAB_COLUMNS = (
    "sample_id",
    "reported_at",
    "lab_name",
    "lab_batch",
    "total_moisture",
    "air_dried_moisture",
    "ash_ad",
    "volatile_matter_ad",
    "fixed_carbon_ad",
    "total_sulfur_ad",
    "gross_ad_kcal_kg",
    "hydrogen_daf",
    "equilibrium_moisture",
    "au_fire_assay_ppm",
    "cu_ppm",
    "ni_pct",
    "lithology",
)


@dataclass
class Capture:
    submission: SampleSubmission
    lithology: RockClass
    truth: CoalTruth | None = None
    assay: dict[str, float] = field(default_factory=dict)


class Scenario:
    def __init__(self, anchor: date, photo_dir: Path, seed: int = 2026) -> None:
        self.rng = np.random.default_rng(seed)
        self.anchor = anchor
        self.photos = {rock: sorted(photo_dir.glob(f"{rock.value}-*.jpg")) for rock in RockClass}
        self.used: dict[RockClass, int] = dict.fromkeys(RockClass, 0)
        self.numbers: dict[str, int] = {}

    def moment(self, days_ago: float) -> datetime:
        day = self.anchor - timedelta(days=int(days_ago))
        minutes = int(self.rng.integers(0, 8 * 60))
        return datetime.combine(day, time(7, 30), WIB) + timedelta(minutes=minutes)

    def _sample_id(self, site: DemoSite) -> str:
        number = self.numbers.get(site.prefix, 100) + 1
        self.numbers[site.prefix] = number
        return f"{site.prefix}-26-{number:04d}"

    def _photo(self, rock: RockClass) -> PhotoIn:
        files = self.photos[rock]
        path = files[self.used[rock] % len(files)]
        self.used[rock] += 1
        return PhotoIn(
            media_type="image/jpeg", data_base64=base64.b64encode(path.read_bytes()).decode("ascii")
        )

    def _submission(self, site: DemoSite, days_ago: float, block: str, rock: RockClass) -> SampleSubmission:
        sample_id = self._sample_id(site)
        offset = self.rng.normal(0.0, 0.004, 2)
        return SampleSubmission(
            sample_id=sample_id,
            client_capture_id=uuid.uuid5(NAMESPACE, sample_id),
            site_id=site.site_id,
            captured_at=self.moment(days_ago),
            captured_by=str(self.rng.choice(SAMPLERS)),
            pit_block=block,
            location=GeoPoint(
                latitude=round(site.latitude + float(offset[0]), 5),
                longitude=round(site.longitude + float(offset[1]), 5),
                accuracy_m=round(float(self.rng.uniform(3.0, 14.0)), 1),
            ),
            photo=self._photo(rock),
        )

    def coal(self, site: DemoSite, days_ago: float, block: str, shift: float = 0.0) -> Capture:
        truth = draw_truth(self.rng, seam_shift_kcal=shift)
        vm = truth.volatile_matter_daf
        rock = (
            RockClass.COAL_LOW_RANK
            if vm > 46.0
            else RockClass.COAL_MEDIUM_RANK
            if vm > 41.0
            else RockClass.COAL_HIGH_RANK
        )
        submission = self._submission(site, days_ago, block, rock)
        submission.field_proximate = field_reading(truth, self.rng)
        return Capture(submission, rock, truth)

    def rock(
        self,
        site: DemoSite,
        days_ago: float,
        block: str,
        rock: RockClass,
        pxrf: str | None = None,
        assay: dict[str, float] | None = None,
    ) -> Capture:
        submission = self._submission(site, days_ago, block, rock)
        submission.pxrf_csv = pxrf
        return Capture(submission, rock, None, assay or {})

    def lab_csv(self, captures: list[Capture], reported: date, batch: str) -> str:
        buffer = io.StringIO()
        writer = csv.DictWriter(buffer, fieldnames=LAB_COLUMNS, lineterminator="\n")
        writer.writeheader()
        for capture in captures:
            row: dict[str, object] = {
                "sample_id": capture.submission.sample_id,
                "reported_at": reported.isoformat(),
                "lab_name": LAB_NAME,
                "lab_batch": batch,
                "lithology": capture.lithology.value,
            }
            if capture.truth is not None:
                lab = lab_reading(capture.truth, self.rng)
                row |= {
                    "total_moisture": lab.total_moisture,
                    "air_dried_moisture": lab.air_dried_moisture,
                    "ash_ad": lab.ash_ad,
                    "volatile_matter_ad": lab.volatile_matter_ad,
                    "fixed_carbon_ad": lab.fixed_carbon_ad,
                    "total_sulfur_ad": lab.sulfur_ad,
                    "gross_ad_kcal_kg": lab.gross_ad_kcal,
                    "hydrogen_daf": lab.hydrogen_daf,
                    "equilibrium_moisture": lab.equilibrium_moisture,
                }
            row |= capture.assay
            writer.writerow(row)
        return buffer.getvalue()
