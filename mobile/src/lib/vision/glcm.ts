import { A } from "@mobily/ts-belt";
import type { TGrayImage } from "@/lib/vision/types";

const LEVELS = 16;
const EPS = 1e-9;
const DISTANCES = [1, 3] as const;
const DIRECTIONS = [
	[0, 1],
	[-1, 1],
	[-1, 0],
	[-1, -1],
] as const;
const PROPERTIES = 6;

export const quantize = (gray: TGrayImage): Int32Array => {
	const levels = new Int32Array(gray.data.length);
	for (let index = 0; index < gray.data.length; index += 1) {
		levels[index] = Math.min(Math.max(Math.floor((gray.data[index] ?? 0) * LEVELS), 0), LEVELS - 1);
	}
	return levels;
};

export const cooccurrence = (
	levels: Int32Array,
	width: number,
	height: number,
	rowStep: number,
	columnStep: number,
): Float64Array => {
	const counts = new Float64Array(LEVELS * LEVELS);
	const rowStart = Math.max(0, -rowStep);
	const rowEnd = height - Math.max(0, rowStep);
	const columnStart = Math.max(0, -columnStep);
	const columnEnd = width - Math.max(0, columnStep);
	for (let row = rowStart; row < rowEnd; row += 1) {
		for (let column = columnStart; column < columnEnd; column += 1) {
			const first = levels[row * width + column] ?? 0;
			const second = levels[(row + rowStep) * width + column + columnStep] ?? 0;
			counts[first * LEVELS + second] = (counts[first * LEVELS + second] ?? 0) + 1;
		}
	}
	const symmetric = new Float64Array(LEVELS * LEVELS);
	let total = 0;
	for (let i = 0; i < LEVELS; i += 1) {
		for (let j = 0; j < LEVELS; j += 1) {
			const value = (counts[i * LEVELS + j] ?? 0) + (counts[j * LEVELS + i] ?? 0);
			symmetric[i * LEVELS + j] = value;
			total += value;
		}
	}
	for (let index = 0; total > 0 && index < symmetric.length; index += 1) {
		symmetric[index] = (symmetric[index] ?? 0) / total;
	}
	return symmetric;
};

const weightedSum = (
	matrix: Float64Array,
	weight: (i: number, j: number, value: number) => number,
): number => {
	let total = 0;
	for (let i = 0; i < LEVELS; i += 1) {
		for (let j = 0; j < LEVELS; j += 1) {
			total += weight(i, j, matrix[i * LEVELS + j] ?? 0);
		}
	}
	return total;
};

export const properties = (matrix: Float64Array): number[] => {
	const meanI = weightedSum(matrix, (i, _, p) => i * p);
	const meanJ = weightedSum(matrix, (_, j, p) => j * p);
	const spreadI = Math.sqrt(weightedSum(matrix, (i, _, p) => p * (i - meanI) ** 2));
	const spreadJ = Math.sqrt(weightedSum(matrix, (_, j, p) => p * (j - meanJ) ** 2));
	const spread = spreadI * spreadJ;
	const covariance = weightedSum(matrix, (i, j, p) => (i - meanI) * (j - meanJ) * p);
	return [
		weightedSum(matrix, (i, j, p) => p * (i - j) ** 2),
		weightedSum(matrix, (i, j, p) => p * Math.abs(i - j)),
		weightedSum(matrix, (i, j, p) => p / (1 + (i - j) ** 2)),
		Math.sqrt(weightedSum(matrix, (_, __, p) => p * p)),
		spread > EPS ? covariance / spread : 1,
		-weightedSum(matrix, (_, __, p) => (p > 0 ? p * Math.log2(p) : 0)),
	];
};

export const glcmFeatures = (gray: TGrayImage): number[] => {
	const levels = quantize(gray);
	return A.flat(
		A.map(DISTANCES, (distance) => {
			const perDirection = A.map(DIRECTIONS, ([rowStep, columnStep]) =>
				properties(cooccurrence(levels, gray.width, gray.height, rowStep * distance, columnStep * distance)),
			);
			return A.makeWithIndex(
				PROPERTIES,
				(property) =>
					A.reduce(perDirection, 0, (total, values) => total + (values[property] ?? 0)) / perDirection.length,
			);
		}),
	) as number[];
};
