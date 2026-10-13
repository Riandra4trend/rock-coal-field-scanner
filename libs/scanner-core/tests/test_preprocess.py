import io

import numpy as np
import pytest
from PIL import Image

from scanner_core.preprocess import (
    INPUT_SIZE,
    ImageDecodeError,
    center_square,
    decode_image,
    encode_jpeg,
    prepare,
)


def _jpeg(width: int, height: int) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (width, height), (120, 90, 60)).save(buffer, format="JPEG")
    return buffer.getvalue()


def test_decode_and_prepare_give_a_float_square() -> None:
    array = prepare(decode_image(_jpeg(320, 200)))
    assert array.shape == (INPUT_SIZE, INPUT_SIZE, 3)
    assert array.dtype == np.float32
    assert 0.0 <= float(array.min()) <= float(array.max()) <= 1.0


def test_center_square_keeps_the_middle() -> None:
    assert center_square(Image.new("RGB", (300, 100))).size == (100, 100)


def test_rejects_garbage_and_tiny_images() -> None:
    with pytest.raises(ImageDecodeError):
        decode_image(b"not an image")
    with pytest.raises(ImageDecodeError):
        decode_image(_jpeg(40, 40))


def test_jpeg_round_trip_stays_close() -> None:
    decoded = prepare(decode_image(encode_jpeg(np.full((96, 96, 3), 0.5), quality=90)))
    assert abs(float(decoded.mean()) - 0.5) < 0.02
