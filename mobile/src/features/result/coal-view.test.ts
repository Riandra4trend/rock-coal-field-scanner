import { describe, expect, it } from "vitest";
import { basisRows, fieldSummary, kcalRange, scaleFor } from "@/features/result/coal-view";
import type { TCoalEstimate } from "@/lib/api/types";
import { FIELD_BASIS } from "@/shared/domain";

const interval = (estimate: number, half: number) => ({
	estimate,
	lower: estimate - half,
	upper: estimate + half,
});

const estimate = (extra: Partial<TCoalEstimate> = {}): TCoalEstimate => ({
	level: 0.9,
	calibration: { version: 3, pairs: 58, rmse_kcal_per_kg: 147, r_squared: 0.82 },
	proximate_dry: { ash: 6.5, volatile_matter: 48.1, fixed_carbon: 45.4, volatile_matter_daf: 51.4 },
	gar_kcal_per_kg: interval(4582, 268),
	gad_kcal_per_kg: null,
	gcv_dry_kcal_per_kg: interval(6490, 380),
	gcv_daf_kcal_per_kg: interval(6942, 406),
	nar_kcal_per_kg: interval(4237, 284),
	gar_mj_per_kg: interval(19.18, 1.12),
	rank: null,
	notes: [],
	unavailable_reason: null,
	...extra,
});

describe("coal estimate view", () => {
	it("lists only the bases the estimate has, each with its unit", () => {
		const rows = basisRows(estimate());
		expect(rows.map((row) => row.label)).toEqual([
			"NAR, net as received",
			"Gross, dry basis",
			"Gross, dry ash free",
			"GAR in MJ/kg",
		]);
		expect(rows[0]?.value).toBe("3,953 to 4,521 kcal/kg");
		expect(rows[3]?.value).toBe("18.1 to 20.3 MJ/kg");
	});

	it("shows nothing when no calibration exists yet", () => {
		const empty = estimate({
			calibration: null,
			gar_kcal_per_kg: null,
			gcv_dry_kcal_per_kg: null,
			gcv_daf_kcal_per_kg: null,
			nar_kcal_per_kg: null,
			gar_mj_per_kg: null,
		});
		expect(basisRows(empty)).toEqual([]);
		expect(kcalRange(null)).toBe("-");
	});

	it("pads the range bar scale and stretches it to include the lab value", () => {
		const plain = scaleFor(interval(5000, 100), null);
		expect(plain.min).toBeCloseTo(4830);
		expect(plain.max).toBeCloseTo(5170);
		const withLab = scaleFor(interval(5000, 100), 5400);
		expect(withLab.max).toBeGreaterThan(5400);
		expect(withLab.min).toBeLessThan(4900);
	});

	it("states the basis of the field values the estimate came from", () => {
		const received = {
			basis: FIELD_BASIS.AS_RECEIVED,
			total_moisture: 29.4,
			ash: 4.6,
			volatile_matter: 33.9,
		};
		expect(fieldSummary(received)).toBe("As received: moisture 29.4%, ash 4.6%, volatile matter 33.9%");
		const airDried = { ...received, basis: FIELD_BASIS.AIR_DRIED, air_dried_moisture: 14.2 };
		expect(fieldSummary(airDried)).toBe(
			"Air dried: moisture 14.2%, ash 4.6%, volatile matter 33.9%; total moisture 29.4%",
		);
	});
});
