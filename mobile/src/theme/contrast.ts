import { A } from "@mobily/ts-belt";

const LINEAR_THRESHOLD = 0.04045;
const WEIGHTS = [0.2126, 0.7152, 0.0722] as const;

const channel = (value: number): number => {
	const scaled = value / 255;
	return scaled <= LINEAR_THRESHOLD ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
};

export const relativeLuminance = (hex: string): number => {
	const digits = hex.replace("#", "");
	const parts = A.map([0, 2, 4], (offset) => Number.parseInt(digits.slice(offset, offset + 2), 16));
	return A.reduce(A.zip(parts, [...WEIGHTS]), 0, (sum, [part, weight]) => sum + channel(part) * weight);
};

export const contrastRatio = (foreground: string, background: string): number => {
	const [light, dark] = A.sort(
		[relativeLuminance(foreground), relativeLuminance(background)],
		(a, b) => b - a,
	);
	return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
};
