import { A, D } from "@mobily/ts-belt";
import { afterEach, describe, expect, it } from "vitest";
import { formatDateTime, formatInterval, formatNumber } from "@/lib/format";
import { LOCALE, setLocale } from "@/lib/i18n/locale";
import { CAPTURE_MESSAGE, CAPTURE_MESSAGE_EN } from "@/messages/capture/message";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { BED_MOISTURE_LABEL_EN, RANK_LABEL_EN, ROCK_CLASS_LABEL_EN } from "@/messages/labels/message";
import { BED_MOISTURE_LABEL_ID, RANK_LABEL_ID, ROCK_CLASS_LABEL_ID } from "@/messages/labels/message.id";

describe("English and Bahasa Indonesia", () => {
	afterEach(() => setLocale(LOCALE.EN));

	it("switches every catalogue at once and back", () => {
		expect(COMMON_MESSAGE.BANNER).toBe("Indicative screening, not an assay");
		setLocale(LOCALE.ID);
		expect(COMMON_MESSAGE.BANNER).toBe("Penyaringan indikatif, bukan hasil uji lab");
		expect(CAPTURE_MESSAGE.SAVE).toBe("Simpan sampel");
		setLocale(LOCALE.EN);
		expect(CAPTURE_MESSAGE.SAVE).toBe(CAPTURE_MESSAGE_EN.SAVE);
	});

	it("leaves no Indonesian entry empty or missing", () => {
		setLocale(LOCALE.ID);
		A.forEach(D.keys(CAPTURE_MESSAGE_EN), (key) => {
			expect(CAPTURE_MESSAGE[key].length).toBeGreaterThan(0);
		});
		expect(D.keys(ROCK_CLASS_LABEL_ID)).toEqual(D.keys(ROCK_CLASS_LABEL_EN));
		expect(D.keys(RANK_LABEL_ID)).toEqual(D.keys(RANK_LABEL_EN));
		expect(D.keys(BED_MOISTURE_LABEL_ID)).toEqual(D.keys(BED_MOISTURE_LABEL_EN));
	});

	it("formats numbers and times the Indonesian way", () => {
		setLocale(LOCALE.ID);
		expect(formatNumber(4850.4)).toBe("4.850");
		expect(formatInterval({ estimate: 4582, lower: 4314.2, upper: 4850.4 })).toBe("4.314 sampai 4.850");
		expect(formatDateTime("2026-10-13T02:15:00Z")).toMatch(/^13 Okt 2026.*09[.:]15 WIB$/);
	});
});
