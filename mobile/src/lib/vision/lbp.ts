import { A } from "@mobily/ts-belt";
import type { TGrayImage } from "@/lib/vision/types";

const NEIGHBOURS = [
	[-1, -1],
	[-1, 0],
	[-1, 1],
	[0, 1],
	[1, 1],
	[1, 0],
	[1, -1],
	[0, -1],
] as const;
const BINS = NEIGHBOURS.length + 2;
const NON_UNIFORM = BINS - 1;
const UNIFORM_TRANSITIONS = 2;

export const halve = (gray: TGrayImage): TGrayImage => {
	const width = Math.floor(gray.width / 2);
	const height = Math.floor(gray.height / 2);
	const data = new Float64Array(width * height);
	const at = (row: number, column: number): number => gray.data[row * gray.width + column] ?? 0;
	for (let row = 0; row < height; row += 1) {
		for (let column = 0; column < width; column += 1) {
			const top = at(2 * row, 2 * column) + at(2 * row, 2 * column + 1);
			const bottom = at(2 * row + 1, 2 * column) + at(2 * row + 1, 2 * column + 1);
			data[row * width + column] = (top + bottom) / 4;
		}
	}
	return { width, height, data };
};

const label = (gray: TGrayImage, row: number, column: number): number => {
	const centre = gray.data[row * gray.width + column] ?? 0;
	const bits = A.map(NEIGHBOURS, ([dr, dc]) =>
		(gray.data[(row + dr) * gray.width + column + dc] ?? 0) >= centre ? 1 : 0,
	);
	const ones = A.reduce(bits, 0, (total: number, bit) => total + bit);
	const transitions = A.reduce(
		A.mapWithIndex(bits, (index, bit) => (bit === bits[(index + 1) % bits.length] ? 0 : 1)),
		0,
		(total: number, change) => total + change,
	);
	return transitions <= UNIFORM_TRANSITIONS ? ones : NON_UNIFORM;
};

export const lbpHistogram = (gray: TGrayImage): number[] => {
	const counts = new Float64Array(BINS);
	const inner = Math.max(gray.width - 2, 0) * Math.max(gray.height - 2, 0);
	for (let row = 1; row < gray.height - 1; row += 1) {
		for (let column = 1; column < gray.width - 1; column += 1) {
			const bin = label(gray, row, column);
			counts[bin] = (counts[bin] ?? 0) + 1;
		}
	}
	return [...A.makeWithIndex(BINS, (bin) => (counts[bin] ?? 0) / Math.max(inner, 1))];
};

export const lbpFeatures = (gray: TGrayImage): number[] => [
	...lbpHistogram(gray),
	...lbpHistogram(halve(gray)),
];
