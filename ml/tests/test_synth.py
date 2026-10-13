import numpy as np
import pytest

from scanner_core.classes import ROCK_CLASSES, RockClass
from scanner_ml.camera import FIELD, SHIFTED, expose
from scanner_ml.noise import worley
from scanner_ml.surface import apply_conditions
from scanner_ml.synth import RECIPES, render_texture


@pytest.mark.parametrize("rock_class", ROCK_CLASSES)
def test_every_recipe_paints_a_valid_rgb_image(rock_class: RockClass) -> None:
    image = render_texture(rock_class, np.random.default_rng(1), 96)
    assert image.shape == (96, 96, 3)
    assert 0.0 <= float(image.min()) <= float(image.max()) <= 1.0
    assert float(image.std()) > 0.003


def test_recipes_cover_every_class() -> None:
    assert set(RECIPES) == set(ROCK_CLASSES)


def test_a_seed_reproduces_an_image_exactly() -> None:
    first = render_texture(RockClass.LATERITE, np.random.default_rng(5), 64)
    second = render_texture(RockClass.LATERITE, np.random.default_rng(5), 64)
    third = render_texture(RockClass.LATERITE, np.random.default_rng(6), 64)
    np.testing.assert_array_equal(first, second)
    assert not np.array_equal(first, third)


def test_coal_is_darker_than_quartz_on_average() -> None:
    rng = np.random.default_rng(3)
    coal = np.mean([render_texture(RockClass.COAL_HIGH_RANK, rng, 64).mean() for _ in range(5)])
    quartz = np.mean([render_texture(RockClass.QUARTZ_VEIN, rng, 64).mean() for _ in range(5)])
    assert coal < 0.2
    assert quartz > 0.6


def test_worley_distances_are_ordered() -> None:
    first, second, ident = worley(np.random.default_rng(2), 48, 8.0)
    assert (first <= second).all()
    assert ident.min() >= 0


def test_surface_conditions_and_camera_keep_values_in_range() -> None:
    rng = np.random.default_rng(4)
    image = render_texture(RockClass.SANDSTONE, rng, 64)
    for profile in (FIELD, SHIFTED):
        exposed = expose(apply_conditions(rng, image), rng, profile)
        assert exposed.shape == image.shape
        assert 0.0 <= float(exposed.min()) <= float(exposed.max()) <= 1.0


def test_shifted_profile_is_darker_than_field() -> None:
    rng = np.random.default_rng(8)
    image = render_texture(RockClass.LIMESTONE, rng, 64)
    field = np.mean([expose(image, rng, FIELD).mean() for _ in range(6)])
    shifted = np.mean([expose(image, rng, SHIFTED).mean() for _ in range(6)])
    assert shifted < field
