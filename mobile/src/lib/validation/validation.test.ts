import { describe, expect, it } from "vitest";
import { previewPxrf } from "@/lib/pxrf-preview";
import {
	fixedCarbonByDifference,
	MEASUREMENT_ERROR,
	parseDecimal,
	type TMeasurementInput,
	validateMeasurements,
} from "@/lib/validation/measurements";
import { isValidSampleId, normalizeSampleId } from "@/lib/validation/sample-id";
import { FIELD_BASIS } from "@/shared/domain";

const input = (values: Partial<TMeasurementInput>): TMeasurementInput => ({
	basis: FIELD_BASIS.AS_RECEIVED,
	totalMoisture: "",
	airDriedMoisture: "",
	ash: "",
	volatileMatter: "",
	fixedCarbon: "",
	totalSulfur: "",
	...values,
});

describe("field measurements", () => {
	it("accepts a decimal comma and computes fixed carbon by difference", () => {
		expect(parseDecimal("31,6")).toBe(31.6);
		expect(fixedCarbonByDifference(31.6, 4.9, 32.8)).toBe(30.7);
		const result = validateMeasurements(input({ totalMoisture: "31,6", ash: "4.9", volatileMatter: "32.8" }));
		expect(result).toMatchObject({ ok: true, fixedCarbon: 30.7, value: { total_moisture: 31.6, ash: 4.9 } });
	});

	it("treats an empty section as no measurements", () => {
		expect(validateMeasurements(input({}))).toEqual({ ok: true, value: null, fixedCarbon: null });
	});

	it("reports each problem by field", () => {
		const result = validateMeasurements(input({ totalMoisture: "abc", ash: "120", totalSulfur: "1.2" }));
		expect(result).toEqual({
			ok: false,
			fixedCarbon: null,
			errors: {
				totalMoisture: MEASUREMENT_ERROR.NOT_A_NUMBER,
				ash: MEASUREMENT_ERROR.RANGE,
				volatileMatter: MEASUREMENT_ERROR.REQUIRED,
			},
		});
	});

	it("needs air-dried moisture for air-dried values and rejects totals over 100", () => {
		const airDried = validateMeasurements(
			input({ basis: FIELD_BASIS.AIR_DRIED, totalMoisture: "30", ash: "6", volatileMatter: "40" }),
		);
		expect(airDried.ok ? null : airDried.errors.airDriedMoisture).toBe(MEASUREMENT_ERROR.REQUIRED);
		const tooMuch = validateMeasurements(input({ totalMoisture: "60", ash: "20", volatileMatter: "30" }));
		expect(tooMuch.ok ? null : tooMuch.errors.volatileMatter).toBe(MEASUREMENT_ERROR.EXCEEDS_100);
	});

	it("accepts a measured fixed carbon only when the analysis closes within half a point", () => {
		const base = { totalMoisture: "31.6", ash: "4.9", volatileMatter: "32.8" };
		const closed = validateMeasurements(input({ ...base, fixedCarbon: "31.1" }));
		expect(closed).toMatchObject({ ok: true, fixedCarbon: 30.7, value: { fixed_carbon: 31.1 } });
		const open = validateMeasurements(input({ ...base, fixedCarbon: "31.3" }));
		expect(open.ok ? null : open.errors.fixedCarbon).toBe(MEASUREMENT_ERROR.NOT_CLOSED);
		const airDried = validateMeasurements(
			input({ ...base, basis: FIELD_BASIS.AIR_DRIED, airDriedMoisture: "14.2", fixedCarbon: "48.1" }),
		);
		expect(airDried).toMatchObject({ ok: true, fixedCarbon: 48.1, value: { fixed_carbon: 48.1 } });
		expect(validateMeasurements(input({ ...base })).ok && closed.ok).toBe(true);
	});
});

describe("sample IDs", () => {
	it("normalises typed and scanned labels", () => {
		expect(normalizeSampleId("  cp-26-0186 ")).toBe("CP-26-0186");
		expect(normalizeSampleId("https://labels.example/s/CP-26-0186/")).toBe("CP-26-0186");
		expect(normalizeSampleId("cp 26 0186")).toBe("CP-26-0186");
		expect(isValidSampleId("CP-26-0186")).toBe(true);
		expect(isValidSampleId("cp")).toBe(false);
	});
});

describe("pXRF preview", () => {
	it("counts readings and lists elements and sample IDs for comma and semicolon files", () => {
		const comma =
			"Sample ID,Reading No,Element,Concentration\nQV-1,1,Au,<LOD\nQV-1,1,As,410\nQV-1,2,Au,14.2\n";
		expect(previewPxrf(comma)).toEqual({ readings: 3, elements: ["Au", "As"], sampleIds: ["QV-1"] });
		const semicolon = "sample;shot;analyte;value\nLT-1;1;Ni;1,62\nLT-1;1;Fe;38,5\n";
		expect(previewPxrf(semicolon)).toEqual({ readings: 2, elements: ["Ni", "Fe"], sampleIds: ["LT-1"] });
		expect(previewPxrf("")).toEqual({ readings: 0, elements: [], sampleIds: [] });
	});
});
