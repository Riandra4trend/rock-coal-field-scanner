import { decode } from "jpeg-js";
import type { TPixels } from "@/lib/vision/types";

const RGBA = 4;
const MAX_MEGAPIXELS = 16;
const MAX_MEMORY_MB = 256;

export const decodeJpeg = (bytes: Uint8Array): TPixels => {
	const image = decode(bytes, {
		useTArray: true,
		formatAsRGBA: true,
		maxResolutionInMP: MAX_MEGAPIXELS,
		maxMemoryUsageInMB: MAX_MEMORY_MB,
	});
	return { width: image.width, height: image.height, channels: RGBA, data: image.data };
};
