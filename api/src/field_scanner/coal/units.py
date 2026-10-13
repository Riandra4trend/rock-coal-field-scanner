"""Calorific value units. The kilocalorie is the International Table calorie (4.1868 J), as used in coal
trade and in ISO 1928; 1 kcal/kg is then exactly 1.8 Btu/lb, since 1 Btu/lb is 2.326 J/g."""

from __future__ import annotations

JOULES_PER_CALORIE = 4.1868
BTU_PER_LB_PER_KCAL_PER_KG = 1.8


def kcal_per_kg_to_mj_per_kg(value: float) -> float:
    return value * JOULES_PER_CALORIE / 1000.0


def mj_per_kg_to_kcal_per_kg(value: float) -> float:
    return value * 1000.0 / JOULES_PER_CALORIE


def kcal_per_kg_to_j_per_g(value: float) -> float:
    return value * JOULES_PER_CALORIE


def j_per_g_to_kcal_per_kg(value: float) -> float:
    return value / JOULES_PER_CALORIE


def kcal_per_kg_to_btu_per_lb(value: float) -> float:
    return value * BTU_PER_LB_PER_KCAL_PER_KG


def btu_per_lb_to_kcal_per_kg(value: float) -> float:
    return value / BTU_PER_LB_PER_KCAL_PER_KG
