import numpy as np
import pytest

from scanner_core import features
from scanner_core.features import FEATURE_NAMES, extract_features, glcm, glcm_properties, hsv, lbp_labels

HARALICK_IMAGE = np.array([[0, 0, 1, 1], [0, 0, 1, 1], [0, 2, 2, 2], [2, 2, 3, 3]], dtype=np.int64)


def test_feature_vector_matches_names_and_is_finite() -> None:
    rng = np.random.default_rng(7)
    vector = extract_features(rng.random((64, 64, 3)))
    assert vector.shape == (len(FEATURE_NAMES),)
    assert len(set(FEATURE_NAMES)) == len(FEATURE_NAMES)
    assert np.isfinite(vector).all()


def test_glcm_horizontal_matches_the_classic_worked_example() -> None:
    matrix = glcm(HARALICK_IMAGE, 0, 1, levels=4) * 24
    expected = np.array([[4, 2, 1, 0], [2, 4, 0, 0], [1, 0, 6, 1], [0, 0, 1, 2]])
    np.testing.assert_allclose(matrix, expected)


def test_glcm_vertical_matches_the_classic_worked_example() -> None:
    matrix = glcm(HARALICK_IMAGE, 1, 0, levels=4) * 24
    one_way = np.array([[3, 0, 2, 0], [0, 2, 2, 0], [0, 0, 1, 2], [0, 0, 0, 0]])
    np.testing.assert_allclose(matrix, one_way + one_way.T)


def test_glcm_properties_of_a_flat_image() -> None:
    flat = np.full((8, 8), 5, dtype=np.int64)
    contrast, dissimilarity, homogeneity, energy, correlation, entropy = glcm_properties(glcm(flat, 0, 1))
    assert (contrast, dissimilarity, entropy) == (0.0, 0.0, 0.0)
    assert homogeneity == pytest.approx(1.0)
    assert energy == pytest.approx(1.0)
    assert correlation == 1.0


def test_lbp_labels_flat_spot_and_checkerboard() -> None:
    assert set(np.unique(lbp_labels(np.full((5, 5), 0.4)))) == {8}
    spot = np.zeros((3, 3))
    spot[1, 1] = 1.0
    assert lbp_labels(spot).tolist() == [[0]]
    checker = (np.indices((6, 6)).sum(axis=0) % 2).astype(np.float64)
    assert set(np.unique(lbp_labels(checker))) == {8, 9}


def test_hsv_primaries_and_grey() -> None:
    rgb = np.array([[[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0], [0.5, 0.5, 0.5]]])
    hue, saturation, value = hsv(rgb)
    np.testing.assert_allclose(hue[0, :3], [0.0, 1 / 3, 2 / 3])
    np.testing.assert_allclose(saturation[0], [1.0, 1.0, 1.0, 0.0])
    np.testing.assert_allclose(value[0], [1.0, 1.0, 1.0, 0.5])


def test_orientation_coherence_separates_bands_from_noise() -> None:
    rows = np.indices((64, 64))[0]
    stripes = np.repeat((0.5 + 0.5 * np.sin(rows / 3.0))[..., None], 3, axis=2)
    noise = np.random.default_rng(3).random((64, 64, 3))
    coherence_index = FEATURE_NAMES.index("orientation_coherence")
    assert extract_features(stripes)[coherence_index] > 0.95
    assert extract_features(noise)[coherence_index] < 0.2


def test_extract_features_rejects_wrong_shapes() -> None:
    with pytest.raises(ValueError, match="RGB image"):
        extract_features(np.zeros((32, 32)))
    with pytest.raises(ValueError, match="RGB image"):
        extract_features(np.zeros((8, 8, 3)))


def test_feature_recipe_is_versioned() -> None:
    assert features.FEATURE_VERSION == "texture-v2"
    assert len(FEATURE_NAMES) == 54


def test_luma_is_three_products_summed_left_to_right() -> None:
    rgb = np.random.default_rng(9).random((16, 16, 3))
    expected = rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114
    np.testing.assert_array_equal(features.grayscale(rgb), expected)
