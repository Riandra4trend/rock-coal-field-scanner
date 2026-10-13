"""Synthetic coal quality for tests and the demo seed. Not data from any real seam or site.

A latent rank between 0 (lignite-like) and 1 (high volatile bituminous-like) drives volatile matter,
moisture, calorific value and hydrogen with noise, in ranges typical of published descriptions of
Indonesian thermal coal. A field kit reads moisture, ash and volatile matter with extra noise and a small
moisture bias; the lab reads the truth with small repeatability noise.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from field_scanner.coal.schemas import FieldBasis, FieldProximateIn


@dataclass(frozen=True)
class CoalTruth:
    total_moisture: float
    air_dried_moisture: float
    equilibrium_moisture: float
    ash_dry: float
    volatile_matter_daf: float
    gross_daf_kcal: float
    sulfur_dry: float
    hydrogen_daf: float


@dataclass(frozen=True)
class LabReading:
    total_moisture: float
    air_dried_moisture: float
    ash_ad: float
    volatile_matter_ad: float
    fixed_carbon_ad: float
    sulfur_ad: float
    gross_ad_kcal: float
    hydrogen_daf: float
    equilibrium_moisture: float


def draw_truth(
    rng: np.random.Generator, seam_shift_kcal: float = 0.0, rank_range: tuple[float, float] = (0.15, 0.85)
) -> CoalTruth:
    rank = float(rng.uniform(*rank_range))
    equilibrium = 32.0 - 20.0 * rank + float(rng.normal(0.0, 1.2))
    return CoalTruth(
        total_moisture=equilibrium + float(rng.uniform(1.0, 7.0)),
        air_dried_moisture=max(2.0, 0.55 * equilibrium + float(rng.normal(0.0, 0.8))),
        equilibrium_moisture=equilibrium,
        ash_dry=float(rng.uniform(2.5, 13.0)),
        volatile_matter_daf=52.0 - 14.0 * rank + float(rng.normal(0.0, 1.2)),
        gross_daf_kcal=6500.0 + 1500.0 * rank + float(rng.normal(0.0, 70.0)) + seam_shift_kcal,
        sulfur_dry=float(rng.uniform(0.12, 1.1)),
        hydrogen_daf=5.0 + 0.5 * rank + float(rng.normal(0.0, 0.12)),
    )


def _on_moisture_basis(value_dry: float, moisture: float) -> float:
    return value_dry * (100.0 - moisture) / 100.0


def field_reading(truth: CoalTruth, rng: np.random.Generator, moisture_bias: float = 0.5) -> FieldProximateIn:
    """What a portable field kit reports, as received: noisier than the lab and slightly biased."""
    total_moisture = truth.total_moisture + moisture_bias + float(rng.normal(0.0, 0.8))
    ash_ar = _on_moisture_basis(truth.ash_dry, total_moisture) + float(rng.normal(0.0, 0.5))
    organic_ar = 100.0 - total_moisture - ash_ar
    volatile_ar = organic_ar * (truth.volatile_matter_daf + float(rng.normal(0.0, 1.0))) / 100.0
    return FieldProximateIn(
        basis=FieldBasis.AS_RECEIVED,
        total_moisture=round(total_moisture, 1),
        ash=round(max(ash_ar, 0.5), 1),
        volatile_matter=round(volatile_ar, 1),
    )


def lab_reading(truth: CoalTruth, rng: np.random.Generator) -> LabReading:
    """What the laboratory reports: proximate and gross value on the air-dried basis, plus total moisture."""
    moisture = truth.air_dried_moisture
    ash_ad = _on_moisture_basis(truth.ash_dry, moisture)
    organic = 100.0 - moisture - ash_ad
    volatile_ad = organic * truth.volatile_matter_daf / 100.0
    gross_ad = truth.gross_daf_kcal * organic / 100.0 + float(rng.normal(0.0, 25.0))
    return LabReading(
        total_moisture=round(truth.total_moisture + float(rng.normal(0.0, 0.3)), 1),
        air_dried_moisture=round(moisture, 2),
        ash_ad=round(ash_ad, 2),
        volatile_matter_ad=round(volatile_ad, 2),
        fixed_carbon_ad=round(organic - volatile_ad, 2),
        sulfur_ad=round(_on_moisture_basis(truth.sulfur_dry, moisture), 2),
        gross_ad_kcal=round(gross_ad),
        hydrogen_daf=round(truth.hydrogen_daf, 2),
        equilibrium_moisture=round(truth.equilibrium_moisture, 1),
    )


def lab_gar(reading: LabReading) -> float:
    """The lab's gross value moved from the air-dried to the as-received basis (GAR), kcal/kg."""
    return reading.gross_ad_kcal * (100.0 - reading.total_moisture) / (100.0 - reading.air_dried_moisture)
