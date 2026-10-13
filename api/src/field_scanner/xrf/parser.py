"""Parse a generic handheld XRF (pXRF) export in long format: one row per element per reading.

Columns are matched by common names (``element``/``analyte``, ``concentration``/``value``, ``error``/``+/-``,
``lod``, ``below_lod``...). Comma, semicolon and tab files are accepted, and a semicolon file may use a
decimal comma, as spreadsheet exports on Indonesian locale settings do. A value below the limit of detection
(``<LOD``, ``ND``, ``< 12.5`` or a set flag) is kept as censored, with its limit when known: never turned into
zero or into the limit itself. Bad rows are reported by row number and skipped; good rows still load.
"""

from __future__ import annotations

import csv
import io
import re
from enum import StrEnum

from pydantic import BaseModel

from field_scanner.messages import XRF_MESSAGES
from field_scanner.textutil import BYTE_ORDER_MARK

MAX_ROWS = 5000
UNIT_TO_PPM = {
    "ppm": 1.0,
    "mg/kg": 1.0,
    "g/t": 1.0,
    "ppb": 0.001,
    "%": 10_000.0,
    "wt%": 10_000.0,
    "pct": 10_000.0,
}
ELEMENTS = frozenset(
    (
        "Ag",
        "Al",
        "As",
        "Au",
        "Ba",
        "Bi",
        "Ca",
        "Cd",
        "Cl",
        "Co",
        "Cr",
        "Cu",
        "Fe",
        "Hg",
        "K",
        "Mg",
        "Mn",
        "Mo",
        "Nb",
        "Ni",
        "P",
        "Pb",
        "Rb",
        "S",
        "Sb",
        "Se",
        "Si",
        "Sn",
        "Sr",
        "Te",
        "Th",
        "Ti",
        "U",
        "V",
        "W",
        "Zn",
        "Zr",
    )
)
ALIASES = {
    "sample_id": ("sample_id", "sample", "sampleid", "sample_no", "id"),
    "reading_id": ("reading_id", "reading", "reading_no", "shot", "test_no"),
    "element": ("element", "analyte", "symbol"),
    "concentration": ("concentration", "value", "conc", "result"),
    "unit": ("unit", "units"),
    "error": ("error", "err", "+/-", "error_2sigma", "uncertainty", "2sigma"),
    "lod": ("lod", "detection_limit", "mdl", "limit_of_detection"),
    "below_lod": ("below_lod", "<lod", "bdl", "censored"),
    "surface": ("surface", "presentation", "sample_type"),
}
CENSORED = re.compile(r"^\s*(<\s*lod|nd|bdl|n\.d\.|<\s*(?P<limit>[0-9.,]+))\s*$", re.IGNORECASE)
TRUE_WORDS = frozenset({"1", "true", "yes", "y", "<lod", "bdl"})


class Surface(StrEnum):
    ROUGH_FACE = "rough_face"
    BAGGED = "bagged"
    PREPARED_CUP = "prepared_cup"
    UNKNOWN = "unknown"


SURFACE_WORDS = {
    "rough": Surface.ROUGH_FACE,
    "rough_face": Surface.ROUGH_FACE,
    "face": Surface.ROUGH_FACE,
    "bag": Surface.BAGGED,
    "bagged": Surface.BAGGED,
    "cup": Surface.PREPARED_CUP,
    "prepared": Surface.PREPARED_CUP,
    "prepared_cup": Surface.PREPARED_CUP,
    "pressed": Surface.PREPARED_CUP,
}


class XrfReading(BaseModel):
    row: int
    sample_id: str | None
    reading_id: str | None
    element: str
    value_ppm: float | None
    error_ppm: float | None
    lod_ppm: float | None
    below_lod: bool
    surface: Surface


class XrfIssue(BaseModel):
    row: int
    column: str
    message: str


class XrfParseResult(BaseModel):
    readings: list[XrfReading]
    issues: list[XrfIssue]


class _RowError(ValueError):
    def __init__(self, column: str, message: str) -> None:
        super().__init__(message)
        self.column = column
        self.message = message


def _header_map(header: list[str]) -> dict[str, int]:
    normalised = [name.strip().lower().replace(" ", "_") for name in header]
    found: dict[str, int] = {}
    for key, names in ALIASES.items():
        for index, name in enumerate(normalised):
            if name in names and key not in found:
                found[key] = index
    return found


def _number(raw: str, column: str, decimal_comma: bool) -> float:
    text = raw.strip().replace(",", ".") if decimal_comma else raw.strip()
    try:
        value = float(text)
    except ValueError as exc:
        raise _RowError(column, XRF_MESSAGES.NOT_A_NUMBER) from exc
    if value < 0:
        raise _RowError(column, XRF_MESSAGES.NEGATIVE)
    return value


def _cell(row: list[str], columns: dict[str, int], key: str) -> str:
    index = columns.get(key)
    return row[index].strip() if index is not None and index < len(row) else ""


def _parse_row(row: list[str], number: int, columns: dict[str, int], decimal_comma: bool) -> XrfReading:
    element = _cell(row, columns, "element").capitalize()
    if element not in ELEMENTS:
        raise _RowError("element", XRF_MESSAGES.UNKNOWN_ELEMENT)
    unit = (_cell(row, columns, "unit") or "ppm").lower()
    if unit not in UNIT_TO_PPM:
        raise _RowError("unit", XRF_MESSAGES.UNKNOWN_UNIT)
    factor = UNIT_TO_PPM[unit]
    raw_value = _cell(row, columns, "concentration")
    censored = CENSORED.match(raw_value)
    flagged = _cell(row, columns, "below_lod").lower() in TRUE_WORDS
    lod_text = _cell(row, columns, "lod")
    lod = _number(lod_text, "lod", decimal_comma) * factor if lod_text else None
    value: float | None = None
    if censored or flagged or raw_value == "":
        if censored and censored.group("limit"):
            lod = _number(censored.group("limit"), "concentration", decimal_comma) * factor
        elif flagged and raw_value and not censored and lod is None:
            lod = _number(raw_value, "concentration", decimal_comma) * factor
    else:
        value = _number(raw_value, "concentration", decimal_comma) * factor
    error_text = _cell(row, columns, "error")
    return XrfReading(
        row=number,
        sample_id=_cell(row, columns, "sample_id") or None,
        reading_id=_cell(row, columns, "reading_id") or None,
        element=element,
        value_ppm=value,
        error_ppm=_number(error_text, "error", decimal_comma) * factor
        if error_text and value is not None
        else None,
        lod_ppm=lod,
        below_lod=value is None,
        surface=SURFACE_WORDS.get(_cell(row, columns, "surface").lower().replace(" ", "_"), Surface.UNKNOWN),
    )


def _dialect(text: str) -> tuple[str, bool]:
    first_line = text.splitlines()[0] if text.strip() else ""
    delimiter = max((";", "\t", ","), key=first_line.count)
    return delimiter, delimiter == ";"


def parse_xrf_csv(text: str, expected_sample_id: str | None = None) -> XrfParseResult:
    content = text.lstrip(BYTE_ORDER_MARK)
    delimiter, decimal_comma = _dialect(content)
    rows = list(csv.reader(io.StringIO(content), delimiter=delimiter))
    if len(rows) < 2:
        return XrfParseResult(
            readings=[], issues=[XrfIssue(row=1, column="file", message=XRF_MESSAGES.EMPTY)]
        )
    columns = _header_map(rows[0])
    missing = [key for key in ("element", "concentration") if key not in columns]
    if missing:
        return XrfParseResult(
            readings=[],
            issues=[XrfIssue(row=1, column=key, message=XRF_MESSAGES.MISSING_COLUMN) for key in missing],
        )
    if len(rows) - 1 > MAX_ROWS:
        return XrfParseResult(
            readings=[], issues=[XrfIssue(row=1, column="file", message=XRF_MESSAGES.TOO_MANY_ROWS)]
        )
    readings: list[XrfReading] = []
    issues: list[XrfIssue] = []
    for number, row in enumerate(rows[1:], start=2):
        if not any(cell.strip() for cell in row):
            continue
        try:
            reading = _parse_row(row, number, columns, decimal_comma)
        except _RowError as error:
            issues.append(XrfIssue(row=number, column=error.column, message=error.message))
            continue
        if expected_sample_id and reading.sample_id and reading.sample_id != expected_sample_id:
            issues.append(XrfIssue(row=number, column="sample_id", message=XRF_MESSAGES.WRONG_SAMPLE))
            continue
        readings.append(reading)
    return XrfParseResult(readings=readings, issues=issues)
