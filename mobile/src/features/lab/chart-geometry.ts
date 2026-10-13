import { A } from "@mobily/ts-belt";
import type { TResidualRow } from "@/lib/api/lab-types";

export type TChartPoint = {
	sampleId: string;
	x: number;
	y: number;
	barTop: number;
	barBottom: number;
	inside: boolean;
};

export type TChartTick = { y: number; value: number };
export type TBatchMark = { x: number; label: string };

export type TChartGeometry = {
	width: number;
	height: number;
	plotLeft: number;
	plotRight: number;
	zeroY: number;
	points: TChartPoint[];
	ticks: TChartTick[];
	batches: TBatchMark[];
	barWidth: number;
};

export const CHART_PADDING = { left: 52, right: 12, top: 24, bottom: 16 } as const;
const TICK_STEP = 100;
const HEADROOM = 1.1;

const halfWidth = (row: TResidualRow): number => Math.max(row.upper - row.estimate, row.estimate - row.lower);

export const symmetricLimit = (rows: readonly TResidualRow[]): number => {
	const extreme = A.reduce(rows, TICK_STEP, (largest, row) =>
		Math.max(largest, Math.abs(row.residual), halfWidth(row)),
	);
	return Math.ceil((extreme * HEADROOM) / TICK_STEP) * TICK_STEP;
};

export const chartGeometry = (
	rows: readonly TResidualRow[],
	width: number,
	height: number,
): TChartGeometry => {
	const limit = symmetricLimit(rows);
	const plotLeft = CHART_PADDING.left;
	const plotRight = Math.max(width - CHART_PADDING.right, plotLeft + 1);
	const top = CHART_PADDING.top;
	const bottom = Math.max(height - CHART_PADDING.bottom, top + 1);
	const toY = (value: number): number => top + ((limit - value) / (2 * limit)) * (bottom - top);
	const step = (plotRight - plotLeft) / Math.max(rows.length, 1);
	const toX = (index: number): number => plotLeft + step * (index + 0.5);
	const points = A.mapWithIndex(rows, (index, row) => ({
		sampleId: row.sample_id,
		x: toX(index),
		y: toY(row.residual),
		barTop: toY(halfWidth(row)),
		barBottom: toY(-halfWidth(row)),
		inside: row.inside,
	}));
	const batches = A.filterMap(
		A.mapWithIndex(rows, (index, row) => ({ index, row })),
		(entry) =>
			entry.index === 0 || rows[entry.index - 1]?.lab_batch !== entry.row.lab_batch
				? { x: plotLeft + step * entry.index, label: entry.row.lab_batch ?? "" }
				: undefined,
	);
	const ticks = A.map([limit, limit / 2, 0, -limit / 2, -limit], (value) => ({ y: toY(value), value }));
	return {
		width,
		height,
		plotLeft,
		plotRight,
		zeroY: toY(0),
		points: [...points],
		ticks: [...ticks],
		batches: [...batches],
		barWidth: Math.max(Math.min(step * 0.55, 18), 3),
	};
};
