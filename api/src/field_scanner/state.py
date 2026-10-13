"""Process-wide state the routes depend on, attached to the app at start-up."""

from __future__ import annotations

from dataclasses import dataclass

from fastapi import Request

from field_scanner.services.intake import IntakeContext
from field_scanner.settings import Settings
from field_scanner.store.db import Database
from field_scanner.vision.bundle import ModelBundle
from field_scanner.xrf.thresholds import ElementRule


@dataclass(frozen=True)
class AppState:
    settings: Settings
    database: Database
    bundle: ModelBundle
    xrf_rules: dict[str, ElementRule]

    @property
    def intake(self) -> IntakeContext:
        return IntakeContext(self.database, self.settings, self.bundle, self.xrf_rules)


def get_state(request: Request) -> AppState:
    state = request.app.state.scanner
    assert isinstance(state, AppState)
    return state
