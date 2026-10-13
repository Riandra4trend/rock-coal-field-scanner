"""Indicative mineral flags from pXRF readings against configurable thresholds.

A flag counts the reported error: a reading is ``indicative`` only when its lower bound (value minus the
reported two-sigma error) clears the threshold, and ``borderline`` when only the value itself does. A
censored reading whose detection limit sits above the threshold is ``inconclusive``, because "not detected"
then cannot rule an anomaly out. Gold is a request for fire assay, never a grade, and arsenic is marked
uncertain where lead is higher, because the main arsenic and lead X-ray lines overlap.
"""

from __future__ import annotations

from collections import defaultdict
from enum import StrEnum

from pydantic import BaseModel

from field_scanner.messages import XRF_MESSAGES
from field_scanner.xrf.parser import Surface, XrfReading
from field_scanner.xrf.thresholds import DEFAULT_RULES, ElementRule


class FlagLevel(StrEnum):
    NOT_DETECTED = "not_detected"
    INCONCLUSIVE = "inconclusive"
    BACKGROUND = "background"
    BORDERLINE = "borderline"
    INDICATIVE = "indicative"
    STRONG = "strong"


RAISED = frozenset({FlagLevel.BORDERLINE, FlagLevel.INDICATIVE, FlagLevel.STRONG})


class ElementFlag(BaseModel):
    element: str
    role: str
    level: FlagLevel
    threshold_ppm: float
    max_ppm: float | None
    error_ppm: float | None
    lod_ppm: float | None
    readings: int
    readings_above: int
    note: str | None = None


class XrfSummary(BaseModel):
    readings: int
    surfaces: list[Surface]
    flags: list[ElementFlag]
    recommendations: list[str]
    caveats: list[str]


def evaluate_element(readings: list[XrfReading], rule: ElementRule) -> ElementFlag:
    detected = [reading for reading in readings if reading.value_ppm is not None]
    limits = [reading.lod_ppm for reading in readings if reading.lod_ppm is not None]
    if not detected:
        lod = min(limits) if limits else None
        level = (
            FlagLevel.INCONCLUSIVE if lod is not None and lod > rule.threshold_ppm else FlagLevel.NOT_DETECTED
        )
        note = XRF_MESSAGES.LOD_ABOVE_THRESHOLD if level is FlagLevel.INCONCLUSIVE else None
        return ElementFlag(
            element=rule.element,
            role=rule.role,
            level=level,
            threshold_ppm=rule.threshold_ppm,
            max_ppm=None,
            error_ppm=None,
            lod_ppm=lod,
            readings=len(readings),
            readings_above=0,
            note=note,
        )
    best = max(detected, key=lambda reading: reading.value_ppm or 0.0)
    value = best.value_ppm or 0.0
    lower = value - (best.error_ppm or 0.0)
    if lower > rule.threshold_ppm * rule.strong_multiple and rule.threshold_ppm > 0:
        level = FlagLevel.STRONG
    elif lower > rule.threshold_ppm:
        level = FlagLevel.INDICATIVE
    elif value > rule.threshold_ppm:
        level = FlagLevel.BORDERLINE
    else:
        level = FlagLevel.BACKGROUND
    return ElementFlag(
        element=rule.element,
        role=rule.role,
        level=level,
        threshold_ppm=rule.threshold_ppm,
        max_ppm=value,
        error_ppm=best.error_ppm,
        lod_ppm=min(limits) if limits else None,
        readings=len(readings),
        readings_above=sum(1 for reading in detected if (reading.value_ppm or 0.0) > rule.threshold_ppm),
    )


def _with_lead_interference(flags: dict[str, ElementFlag]) -> None:
    arsenic, lead = flags.get("As"), flags.get("Pb")
    if (
        arsenic
        and lead
        and arsenic.max_ppm is not None
        and lead.max_ppm is not None
        and lead.max_ppm >= arsenic.max_ppm
    ):
        flags["As"] = arsenic.model_copy(update={"note": XRF_MESSAGES.PB_INTERFERENCE})


def _recommendations(flags: dict[str, ElementFlag]) -> list[str]:
    raised = {element for element, flag in flags.items() if flag.level in RAISED}
    advice: list[str] = []
    if "Au" in raised:
        advice.append(XRF_MESSAGES.RECOMMEND_FIRE_ASSAY)
    elif raised & {"As", "Cu"}:
        advice.append(XRF_MESSAGES.RECOMMEND_PATHFINDER)
    if raised & {"Cu", "Ni", "Zn", "Pb"}:
        advice.append(XRF_MESSAGES.RECOMMEND_LAB_ASSAY)
    if "S" in raised:
        advice.append(XRF_MESSAGES.RECOMMEND_SULFUR)
    return advice


def summarise(readings: list[XrfReading], rules: dict[str, ElementRule] = DEFAULT_RULES) -> XrfSummary:
    by_element: dict[str, list[XrfReading]] = defaultdict(list)
    for reading in readings:
        by_element[reading.element].append(reading)
    flags = {
        element: evaluate_element(by_element[element], rule)
        for element, rule in rules.items()
        if element in by_element
    }
    _with_lead_interference(flags)
    return XrfSummary(
        readings=len(readings),
        surfaces=sorted({reading.surface for reading in readings}),
        flags=[flags[element] for element in rules if element in flags],
        recommendations=_recommendations(flags),
        caveats=[XRF_MESSAGES.SEMI_QUANTITATIVE, XRF_MESSAGES.GOLD_NEEDS_FIRE_ASSAY],
    )
