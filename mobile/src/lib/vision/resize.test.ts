import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { boxCoefficients } from "@/lib/vision/resize";
import { preparePixels } from "@/lib/vision/screen";
import { PARITY, rgbPixels } from "@/lib/vision/test-fixture";

describe("box resize, the server's Pillow resampling ported to TypeScript", () => {
	it.each(
		A.map(PARITY.resize, (resizeCase) => [
			`${resizeCase.width}x${resizeCase.height} to ${resizeCase.size}`,
			resizeCase,
		]),
	)("%s matches Pillow pixel for pixel", (_, resizeCase) => {
		const source = rgbPixels(resizeCase.input, resizeCase.width, resizeCase.height);
		const expected = rgbPixels(resizeCase.expected, resizeCase.size, resizeCase.size);
		const resized = preparePixels(source, resizeCase.size);
		expect(resized.width).toBe(resizeCase.size);
		expect(Array.from(resized.data)).toEqual(Array.from(expected.data));
	});

	it("averages exact three by three blocks when shrinking by three", () => {
		const coefficients = boxCoefficients(384, 128);
		expect(coefficients.size).toBe(5);
		expect(Array.from(coefficients.bounds.slice(0, 4))).toEqual([0, 3, 3, 3]);
		expect(Array.from(coefficients.weights.slice(0, 3))).toEqual([1398101, 1398101, 1398101]);
	});
});
