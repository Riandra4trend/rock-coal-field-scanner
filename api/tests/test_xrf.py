from pathlib import Path

import pytest

from field_scanner.xrf.flags import FlagLevel, summarise
from field_scanner.xrf.parser import Surface, parse_xrf_csv
from field_scanner.xrf.thresholds import ElementRule, ThresholdConfigError, load_rules

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures" / "pxrf"


def _flag(summary_flags: list, element: str):  # type: ignore[no-untyped-def]
    return next(flag for flag in summary_flags if flag.element == element)


def test_parses_a_comma_file_with_censored_values_and_percent_units() -> None:
    result = parse_xrf_csv((FIXTURES / "quartz-vein-shots.csv").read_text(encoding="utf-8"), "QV-26-0031")
    assert result.issues == []
    assert len(result.readings) == 11
    gold = [reading for reading in result.readings if reading.element == "Au"]
    assert [reading.below_lod for reading in gold] == [True, False, True]
    assert gold[0].value_ppm is None and gold[0].lod_ppm == 6.0
    iron = next(reading for reading in result.readings if reading.element == "Fe")
    assert iron.value_ppm == pytest.approx(48_000.0)
    assert iron.surface is Surface.ROUGH_FACE


def test_parses_semicolons_decimal_commas_and_inline_limits() -> None:
    result = parse_xrf_csv((FIXTURES / "laterite-semicolon.csv").read_text(encoding="utf-8"))
    assert result.issues == []
    nickel = [reading.value_ppm for reading in result.readings if reading.element == "Ni"]
    assert nickel == [pytest.approx(16_200.0), pytest.approx(14_800.0)]
    cobalt = next(reading for reading in result.readings if reading.element == "Co")
    assert cobalt.below_lod and cobalt.lod_ppm == 120.0
    gold = next(reading for reading in result.readings if reading.element == "Au")
    assert gold.below_lod and gold.lod_ppm == 7.5
    assert {reading.surface for reading in result.readings} == {Surface.BAGGED}


def test_bad_rows_are_reported_and_good_rows_still_load() -> None:
    text = "element,concentration,unit\nCu,120,ppm\nXx,5,ppm\nNi,abc,ppm\nZn,-4,ppm\nAs,3,furlongs\n"
    result = parse_xrf_csv(text)
    assert [reading.element for reading in result.readings] == ["Cu"]
    assert [(issue.row, issue.column) for issue in result.issues] == [
        (3, "element"),
        (4, "concentration"),
        (5, "concentration"),
        (6, "unit"),
    ]


def test_missing_required_columns_and_wrong_sample_ids() -> None:
    assert [issue.column for issue in parse_xrf_csv("element,unit\nCu,ppm\n").issues] == ["concentration"]
    result = parse_xrf_csv("sample_id,element,concentration\nAA-1,Cu,10\nBB-2,Cu,12\n", "AA-1")
    assert len(result.readings) == 1 and result.issues[0].column == "sample_id"


def test_flags_respect_error_lod_and_lead_interference() -> None:
    readings = parse_xrf_csv((FIXTURES / "quartz-vein-shots.csv").read_text(encoding="utf-8")).readings
    summary = summarise(readings)
    assert _flag(summary.flags, "Au").level is FlagLevel.INDICATIVE
    assert _flag(summary.flags, "Au").readings_above == 1
    assert _flag(summary.flags, "Cu").level is FlagLevel.BORDERLINE
    arsenic = _flag(summary.flags, "As")
    assert arsenic.level is FlagLevel.STRONG
    assert arsenic.note is not None and "lead" in arsenic.note
    assert _flag(summary.flags, "S").level is FlagLevel.INDICATIVE
    assert summary.recommendations[0].startswith("Gold detected by pXRF")
    assert any("semi-quantitative" in caveat for caveat in summary.caveats)


def test_nickel_laterite_and_an_inconclusive_gold_reading() -> None:
    readings = parse_xrf_csv((FIXTURES / "laterite-semicolon.csv").read_text(encoding="utf-8")).readings
    summary = summarise(readings)
    assert _flag(summary.flags, "Ni").level is FlagLevel.STRONG
    assert _flag(summary.flags, "Fe").level is FlagLevel.INDICATIVE
    gold = _flag(summary.flags, "Au")
    assert gold.level is FlagLevel.INCONCLUSIVE
    assert gold.note is not None and "detection limit is above" in gold.note
    assert _flag(summary.flags, "Cu").level is FlagLevel.BACKGROUND


def test_not_detected_below_a_lower_limit() -> None:
    readings = parse_xrf_csv("element,concentration,lod\nCu,<LOD,30\n").readings
    flag = summarise(readings).flags[0]
    assert flag.level is FlagLevel.NOT_DETECTED and flag.lod_ppm == 30.0


def test_thresholds_can_be_overridden_per_site(tmp_path: Path) -> None:
    config = tmp_path / "thresholds.json"
    config.write_text('{"Cu": 200, "Mo": 50}', encoding="utf-8")
    rules = load_rules(config)
    assert rules["Cu"].threshold_ppm == 200.0
    assert rules["Mo"] == ElementRule("Mo", 50.0, "custom")
    readings = parse_xrf_csv("element,concentration,error\nCu,260,20\n").readings
    assert summarise(readings, rules).flags[0].level is FlagLevel.INDICATIVE


@pytest.mark.parametrize(
    "content",
    ['{"Cu": "lots"}', '{"Kryptonite": 5}', '{"Ni": -1}', "[500]", "not json"],
)
def test_a_bad_threshold_file_is_refused(tmp_path: Path, content: str) -> None:
    config = tmp_path / "thresholds.json"
    config.write_text(content, encoding="utf-8")
    with pytest.raises(ThresholdConfigError):
        load_rules(config)
