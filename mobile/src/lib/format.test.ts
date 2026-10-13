import { describe, expect, it } from "vitest";
import {
	fillTemplate,
	formatConcentration,
	formatCoordinate,
	formatDateTime,
	formatInterval,
	formatNumber,
	formatPercent,
	formatSigned,
} from "@/lib/format";

describe("formatting", () => {
	it("formats numbers, intervals and percentages", () => {
		expect(formatNumber(4850.4)).toBe("4,850");
		expect(formatNumber(null)).toBe("-");
		expect(formatInterval({ estimate: 5000, lower: 4812.2, upper: 5190.7 })).toBe("4,812 to 5,191");
		expect(formatPercent(0.9)).toBe("90%");
		expect(formatSigned(120.4)).toBe("+120");
		expect(formatSigned(-250)).toBe("-250");
		expect(formatSigned(0.4)).toBe("0");
		expect(formatSigned(-0.3)).toBe("0");
		expect(formatSigned(0.63, 2)).toBe("+0.63");
	});

	it("shows times in Western Indonesian Time", () => {
		expect(formatDateTime("2026-10-13T02:15:00Z")).toBe("13 Oct 2026, 09:15 WIB");
	});

	it("writes coordinates with hemispheres", () => {
		expect(formatCoordinate(-0.9512, 116.7034)).toMatch(/^0\.95120\D+ S, 116\.70340\D+ E$/);
	});

	it("switches concentrations to per cent above 10,000 ppm", () => {
		expect(formatConcentration(16_200)).toBe("1.62%");
		expect(formatConcentration(560)).toBe("560 ppm");
		expect(formatConcentration(6.5)).toBe("6.5 ppm");
		expect(formatConcentration(null)).toBe("-");
	});

	it("fills templates and leaves unknown keys visible", () => {
		expect(fillTemplate("{count} not synced", { count: 3 })).toBe("3 not synced");
		expect(fillTemplate("{missing}", {})).toBe("{missing}");
	});
});
