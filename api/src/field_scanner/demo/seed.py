"""Seed a demo database through the real services: captures sync, lab batches import, calibrations refit.

The story, counted back from an anchor date: a coal site builds its first calibration from a historical lab
batch, screens new samples with it, then mines into a new seam whose coal is richer than the calibration
expects; that batch trips the drift check and the next refit absorbs it. A mineral prospect adds quartz vein
and laterite samples with pXRF shots and fire assays. The batch still at the lab is written to
``data/demo/lab-results-LAB-2610-D.csv``, ready to import in the app's Lab screen.

Run: ``uv run python -m field_scanner.demo.seed --reset``
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Any

from field_scanner.demo import pxrf
from field_scanner.demo.people import COAL_SITE, MINERAL_SITE, SAMPLERS
from field_scanner.demo.scenario import WIB, Capture, Scenario
from field_scanner.schemas import DispatchRequest
from field_scanner.services.custody import dispatch
from field_scanner.services.intake import IntakeContext, submit_sample
from field_scanner.services.lab_import import import_lab_results
from field_scanner.settings import Settings, load_settings
from field_scanner.store.db import Database
from field_scanner.version import REPOSITORY_ROOT
from field_scanner.vision.bundle import load_bundle
from field_scanner.xrf.thresholds import load_rules
from scanner_core.classes import RockClass

PHOTO_DIR = REPOSITORY_ROOT / "fixtures" / "demo-photos"
SEAM_SHIFT_KCAL = 330.0
GOLD_SEEN = frozenset({0, 4, 8})
PENDING_BATCH = "LAB-2610-D"
LINE_END = "\n"


class Seeder:
    def __init__(self, settings: Settings, anchor: date) -> None:
        self.settings = settings
        self.anchor = anchor
        self.database = Database(settings.database)
        self.database.migrate()
        self.context = IntakeContext(
            self.database, settings, load_bundle(settings.model_dir), load_rules(settings.xrf_thresholds)
        )
        self.scenario = Scenario(anchor, PHOTO_DIR)
        self.versions: list[dict[str, Any]] = []

    def sync(self, captures: list[Capture]) -> None:
        for capture in captures:
            received = capture.submission.captured_at + timedelta(
                minutes=int(self.scenario.rng.integers(5, 240))
            )
            submit_sample(self.context, capture.submission, received)

    def send(self, captures: list[Capture], batch: str) -> None:
        for capture in captures:
            at = capture.submission.captured_at + timedelta(hours=20)
            dispatch(
                self.database,
                capture.submission.sample_id,
                DispatchRequest(lab_batch=batch, actor=SAMPLERS[0]),
                at,
            )

    def report(self, captures: list[Capture], days_ago: int, batch: str) -> None:
        reported = self.anchor - timedelta(days=days_ago)
        text = self.scenario.lab_csv(captures, reported, batch)
        result = import_lab_results(
            self.database, self.settings, text, datetime.combine(reported, time(10, 0), WIB)
        )
        self.versions.append({"batch": batch, **result.model_dump(mode="json")})

    def coal_phase(self, days: list[float], blocks: tuple[str, ...], shift: float = 0.0) -> list[Capture]:
        captures = [
            self.scenario.coal(COAL_SITE, day, blocks[index % len(blocks)], shift)
            for index, day in enumerate(days)
        ]
        self.sync(captures)
        return captures

    def run(self) -> dict[str, Any]:
        history = self.coal_phase([71 - index * 0.8 for index in range(32)], COAL_SITE.blocks[:4])
        self.report(history, 41, "LAB-2608-A")
        september = self.coal_phase([36 - index * 1.2 for index in range(14)], COAL_SITE.blocks[:4])
        self.send(september, "LAB-2609-B")
        self.report(september, 14, "LAB-2609-B")
        new_seam = self.coal_phase(
            [15 - index * 0.7 for index in range(12)], COAL_SITE.blocks[4:], SEAM_SHIFT_KCAL
        )
        self.send(new_seam, "LAB-2610-C")
        self.report(new_seam, 4, "LAB-2610-C")
        recent = self.coal_phase(
            [3.0 - index * 0.25 for index in range(12)], COAL_SITE.blocks[3:], SEAM_SHIFT_KCAL
        )
        self.send(recent[:6], PENDING_BATCH)
        interburden = [
            self.scenario.rock(COAL_SITE, day, "PB-05", rock)
            for day, rock in (
                (2.0, RockClass.SANDSTONE),
                (1.0, RockClass.CLAYSTONE),
                (0.0, RockClass.SANDSTONE),
            )
        ]
        self.sync(interburden)
        self.run_minerals()
        pending = self.write_pending_batch(recent[:6])
        return {
            "anchor": self.anchor.isoformat(),
            "lab_imports": self.versions,
            "pending_lab_csv": str(pending),
        }

    def write_pending_batch(self, captures: list[Capture]) -> Path:
        """The lab results of the batch still at the lab, for importing by hand in the app's Lab screen."""
        path = self.settings.data_dir / "demo" / f"lab-results-{PENDING_BATCH}.csv"
        path.parent.mkdir(parents=True, exist_ok=True)
        text = self.scenario.lab_csv(captures, self.anchor, PENDING_BATCH)
        path.write_text(text, encoding="utf-8", newline=LINE_END)
        return path

    def run_minerals(self) -> None:
        captures = []
        for index in range(10):
            block = MINERAL_SITE.blocks[index % len(MINERAL_SITE.blocks)]
            vein = index % 2 == 0
            rock = RockClass.QUARTZ_VEIN if vein else RockClass.LATERITE
            capture = self.scenario.rock(MINERAL_SITE, 12 - index * 1.1, block, rock)
            sample_id, rng = capture.submission.sample_id, self.scenario.rng
            gold = index in GOLD_SEEN
            shots, assay = pxrf.quartz_vein(sample_id, rng, gold) if vein else pxrf.laterite(sample_id, rng)
            capture.submission.pxrf_csv, capture.assay = shots, assay
            captures.append(capture)
        self.sync(captures)
        self.send(captures, "LAB-2610-M")
        self.report(captures[:6], 2, "LAB-2610-M")


def reset(settings: Settings) -> None:
    settings.database.unlink(missing_ok=True)
    shutil.rmtree(settings.photo_dir, ignore_errors=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reset", action="store_true", help="delete the demo database and photos first")
    parser.add_argument("--anchor", type=date.fromisoformat, default=datetime.now(WIB).date())
    args = parser.parse_args()
    settings = load_settings()
    if args.reset:
        reset(settings)
    summary = Seeder(settings, args.anchor).run()
    sys.stdout.write(json.dumps(summary, indent=2) + "\n")


if __name__ == "__main__":
    main()
