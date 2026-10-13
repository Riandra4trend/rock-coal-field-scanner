import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { CHART_PADDING, chartGeometry, symmetricLimit } from "@/features/lab/chart-geometry";
import type { TResidualRow } from "@/lib/api/lab-types";

const row = (sampleId: string, batch: string, residual: number, half: number): TResidualRow => ({
	sample_id: sampleId,
	pit_block: "PB-01",
	lab_batch: batch,
	reported_at: "2026-10-09",
	calibration_version: 2,
	estimate: 5000,
	lower: 5000 - half,
	upper: 5000 + half,
	lab_gar: 5000 - residual,
	residual,
	inside: Math.abs(residual) <= half,
});

describe("residual chart geometry", () => {
	const rows = [row("A", "LAB-1", 50, 200), row("B", "LAB-1", -120, 200), row("C", "LAB-2", -340, 210)];

	it("uses a symmetric, rounded limit that fits residuals and intervals", () => {
		expect(symmetricLimit(rows)).toBe(400);
		expect(symmetricLimit([])).toBe(200);
	});

	it("puts zero in the middle and residuals above or below it", () => {
		const geometry = chartGeometry(rows, 400, 240);
		const middle = CHART_PADDING.top + (240 - CHART_PADDING.bottom - CHART_PADDING.top) / 2;
		expect(geometry.zeroY).toBeCloseTo(middle);
		expect(geometry.points[0]?.y).toBeLessThan(geometry.zeroY);
		expect(geometry.points[2]?.y).toBeGreaterThan(geometry.zeroY);
		expect(geometry.points[2]?.inside).toBe(false);
	});

	it("spreads samples evenly and marks where each lab batch starts", () => {
		const geometry = chartGeometry(rows, 400, 240);
		const xs = A.map(geometry.points, (point) => point.x);
		const gap = (index: number): number => (xs[index + 1] ?? 0) - (xs[index] ?? 0);
		expect(gap(0)).toBeCloseTo(gap(1));
		expect(A.map(geometry.batches, (batch) => batch.label)).toEqual(["LAB-1", "LAB-2"]);
		expect(A.map(geometry.ticks, (tick) => tick.value)).toEqual([400, 200, 0, -200, -400]);
	});
});
