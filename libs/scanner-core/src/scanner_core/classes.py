"""Rock classes the texture classifier knows, in the order of the model's output columns."""

from __future__ import annotations

from enum import StrEnum


class RockClass(StrEnum):
    COAL_LOW_RANK = "coal_low_rank"
    COAL_MEDIUM_RANK = "coal_medium_rank"
    COAL_HIGH_RANK = "coal_high_rank"
    SANDSTONE = "sandstone"
    CLAYSTONE = "claystone"
    LIMESTONE = "limestone"
    QUARTZ_VEIN = "quartz_vein"
    LATERITE = "laterite"


ROCK_CLASSES: tuple[RockClass, ...] = tuple(RockClass)
COAL_CLASSES: frozenset[RockClass] = frozenset(
    {RockClass.COAL_LOW_RANK, RockClass.COAL_MEDIUM_RANK, RockClass.COAL_HIGH_RANK}
)


def class_index(rock_class: RockClass) -> int:
    return ROCK_CLASSES.index(rock_class)
