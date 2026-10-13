import { match, P } from "ts-pattern";
import { isLocale, LOCALE, type TLocale } from "@/lib/i18n/locale";
import type { TKeyValue } from "@/lib/queue/memory-store";
import { DEFAULTS, STORAGE_KEY } from "@/shared/config";
import { SITE_ID_PATTERN } from "@/shared/domain";

export type TSettings = { apiUrl: string; siteId: string; samplerName: string; locale: TLocale };

export const DEFAULT_SETTINGS: TSettings = {
	apiUrl: DEFAULTS.API_URL,
	siteId: DEFAULTS.SITE_ID,
	samplerName: "",
	locale: LOCALE.EN,
};

const URL_PATTERN = /^https?:\/\/[^\s/]+/i;

export const isValidApiUrl = (value: string): boolean => URL_PATTERN.test(value.trim());

export const sanitizeSettings = (candidate: Partial<TSettings>): TSettings => ({
	apiUrl:
		candidate.apiUrl && isValidApiUrl(candidate.apiUrl)
			? candidate.apiUrl.trim().replace(/\/+$/, "")
			: DEFAULT_SETTINGS.apiUrl,
	siteId:
		candidate.siteId && SITE_ID_PATTERN.test(candidate.siteId) ? candidate.siteId : DEFAULT_SETTINGS.siteId,
	samplerName: (candidate.samplerName ?? "").trim().slice(0, 80),
	locale: isLocale(candidate.locale) ? candidate.locale : DEFAULT_SETTINGS.locale,
});

export const loadSettings = (storage: TKeyValue): TSettings => {
	const raw = storage.read(STORAGE_KEY.SETTINGS);
	const parsed: unknown = match(raw)
		.with(P.string, (text) => {
			try {
				return JSON.parse(text);
			} catch {
				return {};
			}
		})
		.otherwise(() => ({}));
	return sanitizeSettings(
		typeof parsed === "object" && parsed !== null ? (parsed as Partial<TSettings>) : {},
	);
};

export const saveSettings = (storage: TKeyValue, settings: TSettings): TSettings => {
	const clean = sanitizeSettings(settings);
	storage.write(STORAGE_KEY.SETTINGS, JSON.stringify(clean));
	return clean;
};
