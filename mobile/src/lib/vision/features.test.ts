import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { DEVICE_BUNDLE } from "@/lib/vision/bundle";
import { classProbabilities, conformalSet, guardDistance } from "@/lib/vision/classifier";
import { extractFeatures, FEATURE_COUNT, FEATURE_VERSION } from "@/lib/vision/features";
import { toUnitRgb } from "@/lib/vision/image";
import { PARITY, readRepositoryFile, rgbPixels } from "@/lib/vision/test-fixture";

const CARD_PATH = "models/rock-texture/model-card.json";
const FLOAT32_TOLERANCE = 1e-6;
const PROBABILITY_TOLERANCE = 1e-9;

const card = JSON.parse(readRepositoryFile(CARD_PATH).toString()) as {
	onnx_sha256: string;
	classes: string[];
	feature_version: string;
	conformal: { by_mode: { class_conditional: Record<string, { thresholds: (number | null)[] }> } };
};

describe("on-device bundle", () => {
	it("was exported from the committed ONNX graph and its thresholds", () => {
		expect(DEVICE_BUNDLE.onnx_sha256).toBe(card.onnx_sha256);
		expect(PARITY.onnx_sha256).toBe(card.onnx_sha256);
		expect(DEVICE_BUNDLE.classes).toEqual(card.classes);
		expect(DEVICE_BUNDLE.feature_version).toBe(FEATURE_VERSION);
		expect(DEVICE_BUNDLE.feature_count).toBe(FEATURE_COUNT);
		expect(DEVICE_BUNDLE.thresholds).toEqual(card.conformal.by_mode.class_conditional["0.1"]?.thresholds);
	});
});

describe("texture features and classifier, ported from the server", () => {
	it.each(A.map(PARITY.prepared, (prepared) => [prepared.photo, prepared]))("%s", (_, prepared) => {
		const pixels = rgbPixels(prepared.pixels, DEVICE_BUNDLE.input_size, DEVICE_BUNDLE.input_size);
		const features = A.map(extractFeatures(toUnitRgb(pixels)), Math.fround);
		expect(features).toHaveLength(FEATURE_COUNT);
		A.forEachWithIndex(prepared.features, (index, expected) => {
			expect(Math.abs((features[index] ?? 0) - expected)).toBeLessThanOrEqual(
				FLOAT32_TOLERANCE * Math.max(1, Math.abs(expected)),
			);
		});
		const probabilities = classProbabilities(DEVICE_BUNDLE, features);
		A.forEachWithIndex(prepared.probabilities, (index, expected) => {
			expect(Math.abs((probabilities[index] ?? 0) - expected)).toBeLessThanOrEqual(PROBABILITY_TOLERANCE);
		});
		const set = conformalSet(DEVICE_BUNDLE, probabilities);
		expect(A.map(set.members, (index) => DEVICE_BUNDLE.classes[index])).toEqual(prepared.prediction_set);
		expect(guardDistance(DEVICE_BUNDLE.guard, features)).toBeCloseTo(prepared.guard_distance, 6);
	});
});
