import type { TPixels } from "@/lib/vision/types";

const PRECISION_BITS = 22;
const FIXED_ONE = 2 ** PRECISION_BITS;
const FIXED_HALF = 2 ** (PRECISION_BITS - 1);
const BOX_SUPPORT = 0.5;
const RGB = 3;
const BYTE_MAX = 255;

type TCoefficients = { bounds: Int32Array; weights: Int32Array; size: number };

const boxFilter = (x: number): number => (x > -BOX_SUPPORT && x <= BOX_SUPPORT ? 1 : 0);

const toFixed = (weight: number): number =>
	weight < 0 ? Math.trunc(-0.5 + weight * FIXED_ONE) : Math.trunc(0.5 + weight * FIXED_ONE);

export const boxCoefficients = (inSize: number, outSize: number): TCoefficients => {
	const scale = inSize / outSize;
	const filterScale = Math.max(scale, 1);
	const support = BOX_SUPPORT * filterScale;
	const size = Math.ceil(support) * 2 + 1;
	const bounds = new Int32Array(outSize * 2);
	const weights = new Int32Array(outSize * size);
	const inverse = 1 / filterScale;
	const raw = new Float64Array(size);
	for (let out = 0; out < outSize; out += 1) {
		const center = (out + 0.5) * scale;
		const start = Math.max(Math.trunc(center - support + 0.5), 0);
		const count = Math.min(Math.trunc(center + support + 0.5), inSize) - start;
		let total = 0;
		for (let x = 0; x < count; x += 1) {
			raw[x] = boxFilter((x + start - center + 0.5) * inverse);
			total += raw[x] ?? 0;
		}
		for (let x = 0; x < count; x += 1) {
			const weight = raw[x] ?? 0;
			weights[out * size + x] = toFixed(total === 0 ? weight : weight / total);
		}
		bounds[out * 2] = start;
		bounds[out * 2 + 1] = count;
	}
	return { bounds, weights, size };
};

const clip8 = (accumulated: number): number =>
	Math.min(Math.max(Math.floor(accumulated / FIXED_ONE), 0), BYTE_MAX);

const horizontal = (source: TPixels, outWidth: number): Uint8Array => {
	const coefficients = boxCoefficients(source.width, outWidth);
	const out = new Uint8Array(outWidth * source.height * RGB);
	for (let y = 0; y < source.height; y += 1) {
		for (let x = 0; x < outWidth; x += 1) {
			const start = coefficients.bounds[x * 2] ?? 0;
			const count = coefficients.bounds[x * 2 + 1] ?? 0;
			for (let channel = 0; channel < RGB; channel += 1) {
				let sum = FIXED_HALF;
				for (let k = 0; k < count; k += 1) {
					const value = source.data[(y * source.width + start + k) * source.channels + channel] ?? 0;
					sum += value * (coefficients.weights[x * coefficients.size + k] ?? 0);
				}
				out[(y * outWidth + x) * RGB + channel] = clip8(sum);
			}
		}
	}
	return out;
};

const vertical = (source: TPixels, outHeight: number): Uint8Array => {
	const coefficients = boxCoefficients(source.height, outHeight);
	const out = new Uint8Array(source.width * outHeight * RGB);
	for (let y = 0; y < outHeight; y += 1) {
		const start = coefficients.bounds[y * 2] ?? 0;
		const count = coefficients.bounds[y * 2 + 1] ?? 0;
		for (let x = 0; x < source.width; x += 1) {
			for (let channel = 0; channel < RGB; channel += 1) {
				let sum = FIXED_HALF;
				for (let k = 0; k < count; k += 1) {
					const value = source.data[((start + k) * source.width + x) * source.channels + channel] ?? 0;
					sum += value * (coefficients.weights[y * coefficients.size + k] ?? 0);
				}
				out[(y * source.width + x) * RGB + channel] = clip8(sum);
			}
		}
	}
	return out;
};

export const centreSquare = (source: TPixels): TPixels => {
	const side = Math.min(source.width, source.height);
	const left = Math.trunc((source.width - side) / 2);
	const top = Math.trunc((source.height - side) / 2);
	const data = new Uint8Array(side * side * RGB);
	for (let y = 0; y < side; y += 1) {
		for (let x = 0; x < side; x += 1) {
			for (let channel = 0; channel < RGB; channel += 1) {
				data[(y * side + x) * RGB + channel] =
					source.data[((top + y) * source.width + left + x) * source.channels + channel] ?? 0;
			}
		}
	}
	return { width: side, height: side, channels: RGB, data };
};

export const boxResize = (source: TPixels, size: number): TPixels => {
	const wide =
		source.width === size
			? source
			: { width: size, height: source.height, channels: RGB, data: horizontal(source, size) };
	return wide.height === size
		? wide
		: { width: size, height: size, channels: RGB, data: vertical(wide, size) };
};
