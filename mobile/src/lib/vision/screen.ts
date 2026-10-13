import { A } from "@mobily/ts-belt";
import { classProbabilities, conformalSet, guardDistance } from "@/lib/vision/classifier";
import { extractFeatures } from "@/lib/vision/features";
import { toUnitRgb } from "@/lib/vision/image";
import { boxResize, centreSquare } from "@/lib/vision/resize";
import type { TDeviceBundle, TDeviceScore, TDeviceScreening, TPixels } from "@/lib/vision/types";

export const preparePixels = (pixels: TPixels, size: number): TPixels =>
	boxResize(centreSquare(pixels), size);

export const screenPixels = (bundle: TDeviceBundle, pixels: TPixels): TDeviceScreening => {
	const features = A.map(extractFeatures(toUnitRgb(preparePixels(pixels, bundle.input_size))), Math.fround);
	const probabilities = classProbabilities(bundle, features);
	const set = conformalSet(bundle, probabilities);
	return {
		modelVersion: bundle.model_version,
		targetCoverage: bundle.target_coverage,
		predictionSet: [...A.filterMap(set.members, (index) => bundle.classes[index])],
		scores: [
			...A.filterMap(set.order, (index): TDeviceScore | undefined => {
				const rockClass = bundle.classes[index];
				return rockClass === undefined ? undefined : { rockClass, probability: probabilities[index] ?? 0 };
			}),
		],
		unfamiliar: guardDistance(bundle.guard, features) > bundle.guard.threshold,
		noClassPassed: set.noClassPassed,
	};
};
