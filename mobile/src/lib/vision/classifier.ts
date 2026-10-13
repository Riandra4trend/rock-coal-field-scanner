import { A } from "@mobily/ts-belt";
import type { TDeviceBundle, TDeviceGuard } from "@/lib/vision/types";

const SCORE_TOLERANCE = 1e-9;

export type TConformalSet = { members: number[]; order: number[]; noClassPassed: boolean };

export const classProbabilities = (bundle: TDeviceBundle, features: readonly number[]): number[] => {
	const scaled = A.mapWithIndex(
		features,
		(index, value) => (value - (bundle.offset[index] ?? 0)) * (bundle.scale[index] ?? 0),
	);
	const logits = A.mapWithIndex(bundle.coefficients, (row, weights) =>
		A.reduce(
			A.mapWithIndex(weights, (index, weight) => weight * (scaled[index] ?? 0)),
			bundle.intercepts[row] ?? 0,
			(total: number, term) => total + term,
		),
	);
	const highest = A.reduce(logits, Number.NEGATIVE_INFINITY, (top: number, logit) => Math.max(top, logit));
	const exponentials = A.map(logits, (logit) => Math.exp(logit - highest));
	const total = A.reduce(exponentials, 0, (sum: number, value) => sum + value);
	return [...A.map(exponentials, (value) => value / total)];
};

export const passingClasses = (bundle: TDeviceBundle, probabilities: readonly number[]): number[] => {
	const members = A.filter(
		A.makeWithIndex(bundle.classes.length, (index) => index),
		(index) => {
			const threshold = bundle.thresholds[index];
			return (
				threshold === null ||
				threshold === undefined ||
				1 - (probabilities[index] ?? 0) <= threshold + SCORE_TOLERANCE
			);
		},
	);
	return [...A.sort(members, (left, right) => (probabilities[right] ?? 0) - (probabilities[left] ?? 0))];
};

export const guardDistance = (guard: TDeviceGuard, features: readonly number[]): number => {
	const centred = A.mapWithIndex(features, (index, value) => value - (guard.mean[index] ?? 0));
	return A.reduce(
		A.mapWithIndex(
			guard.precision,
			(row, weights) =>
				A.reduce(
					A.mapWithIndex(weights, (column, weight) => weight * (centred[column] ?? 0)),
					0,
					(total: number, term) => total + term,
				) * (centred[row] ?? 0),
		),
		0,
		(total: number, term) => total + term,
	);
};

export const byProbability = (probabilities: readonly number[]): number[] => [
	...A.sort(
		A.makeWithIndex(probabilities.length, (index) => index),
		(left, right) => (probabilities[right] ?? 0) - (probabilities[left] ?? 0),
	),
];

export const conformalSet = (bundle: TDeviceBundle, probabilities: readonly number[]): TConformalSet => {
	const order = byProbability(probabilities);
	const passing = passingClasses(bundle, probabilities);
	return {
		members: A.isEmpty(passing) ? [...A.take(order, 1)] : passing,
		order,
		noClassPassed: A.isEmpty(passing),
	};
};
