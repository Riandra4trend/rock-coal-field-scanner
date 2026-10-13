import { describe, expect, it } from "vitest";
import { createLogger } from "@/lib/logger";
import { contrastRatio } from "@/theme/contrast";
import { COLOR, TOUCH } from "@/theme/tokens";

const TEXT_MINIMUM = 4.5;
const NON_TEXT_MINIMUM = 3;

describe("Field kit tokens meet WCAG contrast where they are used", () => {
	it.each([
		["basalt text on chalk", COLOR.BASALT, COLOR.CHALK],
		["muted text on chalk", COLOR.BASALT_MUTED, COLOR.CHALK],
		["basalt text on sandstone inputs", COLOR.BASALT, COLOR.SANDSTONE],
		["muted text on sandstone cards", COLOR.BASALT_MUTED, COLOR.SANDSTONE_LIGHT],
		["basalt text on the lime primary button", COLOR.BASALT, COLOR.SIGNAL_LIME],
		["basalt text on ore gold flags", COLOR.BASALT, COLOR.ORE_GOLD],
		["chalk text on the coal banner", COLOR.CHALK, COLOR.COAL],
		["alert red text on chalk", COLOR.ALERT_RED, COLOR.CHALK],
	])("%s", (_, foreground, background) => {
		expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(TEXT_MINIMUM);
	});

	it("lime alone does not separate from chalk, so the primary button carries a basalt outline", () => {
		expect(contrastRatio(COLOR.SIGNAL_LIME, COLOR.CHALK)).toBeLessThan(NON_TEXT_MINIMUM);
		expect(contrastRatio(COLOR.BASALT, COLOR.CHALK)).toBeGreaterThanOrEqual(NON_TEXT_MINIMUM);
	});

	it("gold is never used as text on chalk", () => {
		expect(contrastRatio(COLOR.ORE_GOLD, COLOR.CHALK)).toBeLessThan(TEXT_MINIMUM);
	});

	it("alert red text needs a chalk callout inside sandstone cards, but its outlines still read", () => {
		expect(contrastRatio(COLOR.ALERT_RED, COLOR.SANDSTONE_LIGHT)).toBeLessThan(TEXT_MINIMUM);
		expect(contrastRatio(COLOR.ALERT_RED, COLOR.SANDSTONE_LIGHT)).toBeGreaterThanOrEqual(NON_TEXT_MINIMUM);
	});

	it("keeps touch targets at glove size", () => {
		expect(TOUCH.MIN).toBeGreaterThanOrEqual(48);
	});
});

describe("structured logger", () => {
	it("writes one JSON object per line with version and redacts personal data", () => {
		const lines: string[] = [];
		const logger = createLogger("field-scanner-mobile", "0.1.0", (line) => lines.push(line));
		logger.info("sync.done", {
			sampleId: "CP-26-0001",
			captured_by: "Rina Kartika",
			note: "mail rina@example.co.id",
			location: { latitude: -0.95 },
		});
		const entry = JSON.parse(lines[0] ?? "{}");
		expect(entry).toMatchObject({
			level: "info",
			service: "field-scanner-mobile",
			version: "0.1.0",
			event: "sync.done",
			sampleId: "CP-26-0001",
		});
		expect(entry.captured_by).toBe("***");
		expect(entry.note).toBe("mail ***");
		expect(entry.location.latitude).toBe("***");
	});
});
