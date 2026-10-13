import type { TGrayImage, TPixels, TRgbImage } from "@/lib/vision/types";

const LUMA = [0.299, 0.587, 0.114] as const;
const BYTE_MAX = 255;
const RGB = 3;

export const toUnitRgb = (pixels: TPixels): TRgbImage => {
	const count = pixels.width * pixels.height;
	const data = new Float64Array(count * RGB);
	for (let index = 0; index < count; index += 1) {
		for (let channel = 0; channel < RGB; channel += 1) {
			data[index * RGB + channel] = Math.fround(
				(pixels.data[index * pixels.channels + channel] ?? 0) / BYTE_MAX,
			);
		}
	}
	return { width: pixels.width, height: pixels.height, data };
};

export const grayscale = (rgb: TRgbImage): TGrayImage => {
	const count = rgb.width * rgb.height;
	const data = new Float64Array(count);
	for (let index = 0; index < count; index += 1) {
		data[index] =
			(rgb.data[index * RGB] ?? 0) * LUMA[0] +
			(rgb.data[index * RGB + 1] ?? 0) * LUMA[1] +
			(rgb.data[index * RGB + 2] ?? 0) * LUMA[2];
	}
	return { width: rgb.width, height: rgb.height, data };
};

export const mean = (values: ArrayLike<number>): number => {
	let total = 0;
	for (let index = 0; index < values.length; index += 1) {
		total += values[index] ?? 0;
	}
	return total / Math.max(values.length, 1);
};

export const std = (values: ArrayLike<number>): number => {
	const centre = mean(values);
	let total = 0;
	for (let index = 0; index < values.length; index += 1) {
		const offset = (values[index] ?? 0) - centre;
		total += offset * offset;
	}
	return Math.sqrt(total / Math.max(values.length, 1));
};

export const percentile = (sorted: Float64Array, percent: number): number => {
	const position = (sorted.length - 1) * (percent / 100);
	const below = Math.floor(position);
	const fraction = position - below;
	const low = sorted[below] ?? 0;
	const high = sorted[Math.min(below + 1, sorted.length - 1)] ?? low;
	const difference = high - low;
	return fraction >= 0.5 ? high - difference * (1 - fraction) : low + difference * fraction;
};

export const channel = (rgb: TRgbImage, index: number): Float64Array => {
	const count = rgb.width * rgb.height;
	const data = new Float64Array(count);
	for (let pixel = 0; pixel < count; pixel += 1) {
		data[pixel] = rgb.data[pixel * RGB + index] ?? 0;
	}
	return data;
};
