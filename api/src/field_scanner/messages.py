"""Every sentence the API sends to a person: error copy, caveats, notes and recommendations.

Codes are stable keys; the app maps them to its own copy where it shows them, and these English texts are
the fallback. Nothing user-facing is written inline elsewhere in the API.
"""

from __future__ import annotations

from typing import Final

DISCLAIMER: Final = "Indicative screening, not an assay."


class ErrorCode:
    VALIDATION_ERROR: Final = "validation_error"
    NOT_FOUND: Final = "not_found"
    SAMPLE_CONFLICT: Final = "sample_conflict"
    INVALID_TRANSITION: Final = "invalid_transition"
    PAYLOAD_TOO_LARGE: Final = "payload_too_large"
    UNREADABLE_PHOTO: Final = "unreadable_photo"
    METHOD_NOT_ALLOWED: Final = "method_not_allowed"
    BAD_REQUEST: Final = "bad_request"
    INTERNAL_ERROR: Final = "internal_error"


ERROR_MESSAGES: Final[dict[str, str]] = {
    ErrorCode.VALIDATION_ERROR: "Some values are missing or out of range.",
    ErrorCode.NOT_FOUND: "That record does not exist.",
    ErrorCode.SAMPLE_CONFLICT: "This sample ID is already registered from another capture.",
    ErrorCode.INVALID_TRANSITION: "This sample already has its lab result, so it cannot be sent again.",
    ErrorCode.PAYLOAD_TOO_LARGE: "The upload is larger than the limit.",
    ErrorCode.UNREADABLE_PHOTO: "The photo could not be read. Retake it.",
    ErrorCode.METHOD_NOT_ALLOWED: "That method is not allowed here.",
    ErrorCode.BAD_REQUEST: "The request could not be processed.",
    ErrorCode.INTERNAL_ERROR: "Something went wrong on the server. Quote the request ID if it keeps happening.",
}


def error_message(code: str) -> str:
    return ERROR_MESSAGES.get(code, ERROR_MESSAGES[ErrorCode.BAD_REQUEST])


class CoalMessages:
    MISSING_INPUT: Final = "A value needed for this calculation is missing."
    OUT_OF_RANGE: Final = "A coal quality value is out of range."
    NOT_CLOSED: Final = "The proximate analysis does not add up to 100 per cent."
    REQUIRED: Final = "Required for this calculation."
    PERCENT_RANGE: Final = "Must be at least 0 and below 100 per cent."
    HYDROGEN_RANGE: Final = "Hydrogen must be between 0 and 15 per cent."
    NO_ASH_ON_DAF: Final = "Ash cannot be reported on the dry, ash-free basis."
    NO_ORGANIC: Final = "Volatile matter and fixed carbon are both zero."
    PROXIMATE_BASIS: Final = "Proximate values must be as received, air dried or dry."
    DRY_HAS_NO_MOISTURE: Final = "A dry basis analysis has no moisture."
    EXCEEDS_100: Final = "Moisture, ash and volatile matter exceed 100 per cent."
    CLOSURE: Final = "Moisture, ash, volatile matter and fixed carbon must total 100 per cent."
    PARR_DENOMINATOR: Final = "Ash and sulfur are too high for the Parr formulas."
    NO_CALIBRATION: Final = "No site calibration yet. Import lab results for at least {count} field samples."
    NOT_ENOUGH_PAIRS: Final = "At least {required} field-to-lab pairs are needed; {available} are available."
    DEGENERATE_DESIGN: Final = "The field values do not vary enough to fit a calibration."
    BASIS_NOTE: Final = (
        "GAR estimated from field values through site calibration v{version} "
        "({pairs} field-to-lab pairs), {level:.0%} prediction interval. "
        "Other bases are converted from GAR with the field moisture and ash."
    )
    NAR_FROM_ULTIMATE: Final = "NAR from the supplied hydrogen (ISO 1928, constant pressure)."
    NAR_FROM_HISTORY: Final = (
        "NAR range from the site's hydrogen history ({count} lab results, {low:.2f} to {high:.2f}% daf)."
    )
    NAR_UNAVAILABLE: Final = "NAR needs hydrogen. No hydrogen result is on file for this site."
    NAR_WITHOUT_OXYGEN: Final = "Oxygen and nitrogen not supplied; their small ISO 1928 term is left out."
    BED_MOISTURE_EQUILIBRIUM: Final = (
        "Rank uses the site's median equilibrium moisture ({value:.1f}%) as bed moisture."
    )
    BED_MOISTURE_TOTAL: Final = "No equilibrium moisture on file; rank uses total moisture, which can include surface water and understate rank."
    SULFUR_FIELD: Final = "Sulfur from the field measurement."
    SULFUR_SITE: Final = "Sulfur not measured; the site's median lab sulfur ({value:.2f}% dry) is used."
    SULFUR_ASSUMED: Final = "Sulfur not measured and none on file; the Parr sulfur terms use 0%."
    AGGLOMERATING_UNKNOWN: Final = "Agglomerating character is unknown, and it decides between subbituminous A and high volatile C bituminous."
    RANK_RANGE: Final = (
        "The calorific interval crosses an ASTM D388 boundary, so more than one rank is possible."
    )
    DULONG_NOTE: Final = "Dulong's formula from the supplied ultimate analysis, as a cross-check."
    RANK_NEEDS_CALORIFIC: Final = (
        "Rank below 69% dmmf fixed carbon needs a calorific value; none could be estimated."
    )


class XrfMessages:
    EMPTY: Final = "The pXRF file has no readings."
    MISSING_COLUMN: Final = "Required column missing."
    NOT_A_NUMBER: Final = "Not a number."
    NEGATIVE: Final = "Must not be negative."
    UNKNOWN_UNIT: Final = "Unknown unit; use ppm, ppb, % or g/t."
    UNKNOWN_ELEMENT: Final = "Unknown element symbol."
    WRONG_SAMPLE: Final = "Reading belongs to a different sample ID."
    TOO_MANY_ROWS: Final = "The file has more rows than the limit."
    SEMI_QUANTITATIVE: Final = "Handheld XRF on rough, unprepared rock is semi-quantitative: surface, moisture and grain size change the result."
    GOLD_NEEDS_FIRE_ASSAY: Final = (
        "Low-grade gold usually sits below handheld XRF detection limits; only fire assay gives a gold grade."
    )
    LOD_ABOVE_THRESHOLD: Final = (
        "Not detected, but the detection limit is above the threshold, so this is inconclusive."
    )
    PB_INTERFERENCE: Final = (
        "Lead is high here, and the main arsenic and lead X-ray lines overlap, so arsenic is uncertain."
    )
    RECOMMEND_FIRE_ASSAY: Final = "Gold detected by pXRF. Send for fire assay to confirm."
    RECOMMEND_PATHFINDER: Final = "Gold pathfinder anomaly (arsenic or copper). Consider fire assay."
    RECOMMEND_LAB_ASSAY: Final = "Base metal indication. Send for laboratory assay."
    RECOMMEND_SULFUR: Final = "High sulfur indication. Confirm total sulfur in the laboratory."


class RockMessages:
    UNFAMILIAR_PHOTO: Final = "This photo does not look like the rock photos the model was trained on. Treat the classes as unreliable."
    NO_CLASS_PASSED: Final = "No class passed its threshold: the photo is unlike the calibration photos, so the set shows only the most likely class."
    SYNTHETIC_MODEL: Final = (
        "Classifier trained and calibrated on synthetic textures only; accuracy on real rock is unknown."
    )
    COVERAGE_NOTE: Final = "The set holds the true class about {coverage:.0%} of the time for photos like the calibration photos."
    TOO_BRIGHT: Final = "Large parts of the photo are washed out. Avoid direct glare."
    LOW_RESOLUTION: Final = "The photo is small. Move closer or use the full camera resolution."


class LabMessages:
    UNKNOWN_SAMPLE: Final = "No sample with this ID has been synced."
    DUPLICATE_ROW: Final = "This sample ID appears more than once in the file."
    MISSING_COLUMN: Final = "Required column missing."
    NOT_A_NUMBER: Final = "Not a number."
    BAD_DATE: Final = "Use a date like 2026-10-13."
    UNKNOWN_LITHOLOGY: Final = "Unknown lithology key."
    DRIFT_COVERAGE: Final = "Only {hits} of the last {count} lab results fell inside their stated intervals; the calibration may have drifted."
    DRIFT_BIAS: Final = (
        "Recent estimates are off by {bias:+.0f} kcal/kg on average; the calibration may have drifted."
    )
    NO_DRIFT: Final = "Recent lab results agree with the stated intervals."
    TOO_FEW_FOR_DRIFT: Final = "Not enough recent lab results to judge drift."


COAL_MESSAGES = CoalMessages
XRF_MESSAGES = XrfMessages
ROCK_MESSAGES = RockMessages
LAB_MESSAGES = LabMessages
