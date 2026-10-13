import { match } from "ts-pattern";
import { mean, std } from "@/lib/vision/image";
import type { TGrayImage } from "@/lib/vision/types";

const EPS = 1e-9;
const EDGE_MAGNITUDE = 0.08;

const derivative = (at: (index: number) => number, index: number, length: number): number =>
	match({ tooShort: length < 2, first: index === 0, last: index === length - 1 })
		.with({ tooShort: true }, () => 0)
		.with({ first: true }, () => at(1) - at(0))
		.with({ last: true }, () => at(index) - at(index - 1))
		.otherwise(() => (at(index + 1) - at(index - 1)) / 2);

export type TGradients = { rows: Float64Array; columns: Float64Array };

export const gradients = (gray: TGrayImage): TGradients => {
	const rows = new Float64Array(gray.data.length);
	const columns = new Float64Array(gray.data.length);
	const pixel = (row: number, column: number): number => gray.data[row * gray.width + column] ?? 0;
	for (let row = 0; row < gray.height; row += 1) {
		for (let column = 0; column < gray.width; column += 1) {
			rows[row * gray.width + column] = derivative((r) => pixel(r, column), row, gray.height);
			columns[row * gray.width + column] = derivative((c) => pixel(row, c), column, gray.width);
		}
	}
	return { rows, columns };
};

export const gradientFeatures = (gray: TGrayImage): number[] => {
	const { rows, columns } = gradients(gray);
	const magnitude = new Float64Array(rows.length);
	let jxx = 0;
	let jyy = 0;
	let jxy = 0;
	let edges = 0;
	for (let index = 0; index < rows.length; index += 1) {
		const gx = columns[index] ?? 0;
		const gy = rows[index] ?? 0;
		magnitude[index] = Math.hypot(gx, gy);
		jxx += gx * gx;
		jyy += gy * gy;
		jxy += gx * gy;
		edges += (magnitude[index] ?? 0) > EDGE_MAGNITUDE ? 1 : 0;
	}
	const count = Math.max(rows.length, 1);
	const [xx, yy, xy] = [jxx / count, jyy / count, jxy / count];
	const coherence = Math.sqrt((xx - yy) ** 2 + 4 * xy ** 2) / (xx + yy + EPS);
	return [mean(magnitude), std(magnitude), edges / count, coherence];
};
