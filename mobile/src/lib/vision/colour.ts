import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { channel, mean, percentile, std } from "@/lib/vision/image";
import type { TRgbImage } from "@/lib/vision/types";

const EPS = 1e-9;
const SPECULAR_VALUE = 0.92;
const SPECULAR_SATURATION = 0.15;
const HUE_SECTORS = 6;
const PERCENTILES = [10, 50, 90] as const;
const RGB = 3;

type THsv = { hue: Float64Array; saturation: Float64Array; value: Float64Array };

const remainder = (dividend: number, divisor: number): number => {
	const rest = dividend % divisor;
	return rest !== 0 && rest < 0 !== divisor < 0 ? rest + divisor : rest;
};

const hueOf = (red: number, green: number, blue: number, value: number, delta: number): number => {
	const safe = Math.max(delta, EPS);
	return match({ flat: delta <= EPS, redLeads: value === red, greenLeads: value === green })
		.with({ flat: true }, () => 0)
		.with({ redLeads: true }, () => remainder((green - blue) / safe, HUE_SECTORS))
		.with({ greenLeads: true }, () => (blue - red) / safe + 2)
		.otherwise(() => (red - green) / safe + 4);
};

export const hsv = (rgb: TRgbImage): THsv => {
	const count = rgb.width * rgb.height;
	const hue = new Float64Array(count);
	const saturation = new Float64Array(count);
	const value = new Float64Array(count);
	for (let index = 0; index < count; index += 1) {
		const red = rgb.data[index * RGB] ?? 0;
		const green = rgb.data[index * RGB + 1] ?? 0;
		const blue = rgb.data[index * RGB + 2] ?? 0;
		const high = Math.max(red, green, blue);
		const delta = high - Math.min(red, green, blue);
		value[index] = high;
		saturation[index] = high > EPS ? delta / Math.max(high, EPS) : 0;
		hue[index] = hueOf(red, green, blue, high, delta) / HUE_SECTORS;
	}
	return { hue, saturation, value };
};

const weightedHue = (hsvImage: THsv): [number, number] => {
	let weight = 0;
	let cosine = 0;
	let sine = 0;
	for (let index = 0; index < hsvImage.hue.length; index += 1) {
		const saturation = hsvImage.saturation[index] ?? 0;
		const angle = 2 * Math.PI * (hsvImage.hue[index] ?? 0);
		weight += saturation;
		cosine += saturation * Math.cos(angle);
		sine += saturation * Math.sin(angle);
	}
	return [cosine / (weight + EPS), sine / (weight + EPS)];
};

const specularShare = (hsvImage: THsv): number => {
	let specular = 0;
	for (let index = 0; index < hsvImage.value.length; index += 1) {
		const bright = (hsvImage.value[index] ?? 0) > SPECULAR_VALUE;
		specular += bright && (hsvImage.saturation[index] ?? 0) < SPECULAR_SATURATION ? 1 : 0;
	}
	return specular / Math.max(hsvImage.value.length, 1);
};

const chromaticity = (rgb: TRgbImage): [number, number] => {
	const count = rgb.width * rgb.height;
	let red = 0;
	let green = 0;
	for (let index = 0; index < count; index += 1) {
		const r = rgb.data[index * RGB] ?? 0;
		const g = rgb.data[index * RGB + 1] ?? 0;
		const total = r + g + (rgb.data[index * RGB + 2] ?? 0) + EPS;
		red += r / total;
		green += g / total;
	}
	return [red / Math.max(count, 1), green / Math.max(count, 1)];
};

export const colourFeatures = (rgb: TRgbImage): number[] => {
	const channels = [channel(rgb, 0), channel(rgb, 1), channel(rgb, 2)];
	const hsvImage = hsv(rgb);
	const sortedValue = Float64Array.from(hsvImage.value).sort();
	return [
		...A.map(channels, mean),
		...A.map(channels, std),
		mean(hsvImage.saturation),
		std(hsvImage.saturation),
		mean(hsvImage.value),
		std(hsvImage.value),
		...A.map(PERCENTILES, (percent) => percentile(sortedValue, percent)),
		...weightedHue(hsvImage),
		specularShare(hsvImage),
		...chromaticity(rgb),
	];
};
