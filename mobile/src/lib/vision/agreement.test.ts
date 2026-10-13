import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { DEVICE_BUNDLE } from "@/lib/vision/bundle";
import { decodeJpeg } from "@/lib/vision/jpeg";
import { screenPixels } from "@/lib/vision/screen";
import { PARITY, readRepositoryFile } from "@/lib/vision/test-fixture";

const PHOTO_DIRECTORY = "fixtures/demo-photos/";
const MINIMUM_AGREEMENT = 38;
const DECODE_TIMEOUT_MS = 60_000;

describe("on-phone screening against the server on the 40 demo photos", () => {
	it(
		"decodes each JPEG in JavaScript and mostly reaches the server's prediction set",
		() => {
			const outcomes = A.map(PARITY.agreement, (expected) => {
				const pixels = decodeJpeg(Uint8Array.from(readRepositoryFile(`${PHOTO_DIRECTORY}${expected.photo}`)));
				return {
					photo: expected.photo,
					same: A.eq(
						screenPixels(DEVICE_BUNDLE, pixels).predictionSet,
						expected.prediction_set,
						(a, b) => a === b,
					),
				};
			});
			const agreeing = A.filter(outcomes, (outcome) => outcome.same).length;
			expect(outcomes).toHaveLength(40);
			expect(agreeing).toBeGreaterThanOrEqual(MINIMUM_AGREEMENT);
		},
		DECODE_TIMEOUT_MS,
	);
});
