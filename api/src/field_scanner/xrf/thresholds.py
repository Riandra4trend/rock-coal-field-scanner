"""Element rules for pXRF flags. The thresholds are illustrative demo defaults, not geochemical standards:
each site sets its own from its background population, with ``SCANNER_XRF_THRESHOLDS`` pointing at a JSON
file of ``{"Cu": 500, ...}`` in ppm. A bad file stops the server at start-up instead of letting it flag
readings against numbers nobody chose."""

from __future__ import annotations

import json
from dataclasses import dataclass, replace
from pathlib import Path

from pydantic import TypeAdapter, ValidationError

from field_scanner.xrf.parser import ELEMENTS

CUSTOM_ROLE = "custom"
_OVERRIDES = TypeAdapter(dict[str, float])


class ThresholdConfigError(ValueError):
    """The site's threshold file cannot be used."""


@dataclass(frozen=True)
class ElementRule:
    element: str
    threshold_ppm: float
    role: str
    strong_multiple: float = 2.0


DEFAULT_RULES: dict[str, ElementRule] = {
    rule.element: rule
    for rule in (
        ElementRule("Au", 0.0, "target"),
        ElementRule("Cu", 500.0, "target_and_pathfinder"),
        ElementRule("Ni", 5_000.0, "target"),
        ElementRule("Fe", 250_000.0, "indicator"),
        ElementRule("S", 10_000.0, "indicator"),
        ElementRule("As", 100.0, "pathfinder"),
        ElementRule("Pb", 1_000.0, "interference_check"),
        ElementRule("Zn", 1_000.0, "target"),
    )
}


def _overrides(path: Path) -> dict[str, float]:
    try:
        overrides = _OVERRIDES.validate_python(json.loads(path.read_text(encoding="utf-8")))
    except (OSError, ValueError, ValidationError) as exc:
        raise ThresholdConfigError(f"{path.name} is not a JSON object of element thresholds in ppm") from exc
    for element, threshold in overrides.items():
        if element not in ELEMENTS:
            raise ThresholdConfigError(f"{element} is not an element symbol")
        if threshold < 0:
            raise ThresholdConfigError(f"the threshold for {element} is negative")
    return overrides


def load_rules(path: Path | None) -> dict[str, ElementRule]:
    if path is None:
        return DEFAULT_RULES
    rules = dict(DEFAULT_RULES)
    for element, threshold in _overrides(path).items():
        base = rules.get(element, ElementRule(element, threshold, CUSTOM_ROLE))
        rules[element] = replace(base, threshold_ppm=threshold)
    return rules
