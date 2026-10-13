import { colourFeatures } from "@/lib/vision/colour";
import { glcmFeatures } from "@/lib/vision/glcm";
import { gradientFeatures } from "@/lib/vision/gradient";
import { grayscale } from "@/lib/vision/image";
import { lbpFeatures } from "@/lib/vision/lbp";
import type { TRgbImage } from "@/lib/vision/types";

export const FEATURE_VERSION = "texture-v2";
export const FEATURE_COUNT = 54;

export const extractFeatures = (rgb: TRgbImage): number[] => {
	const gray = grayscale(rgb);
	return [...colourFeatures(rgb), ...glcmFeatures(gray), ...lbpFeatures(gray), ...gradientFeatures(gray)];
};
