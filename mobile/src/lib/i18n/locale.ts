import { A, D } from "@mobily/ts-belt";

export const LOCALE = { EN: "en", ID: "id" } as const;
export type TLocale = (typeof LOCALE)[keyof typeof LOCALE];

export const LOCALES: readonly TLocale[] = [LOCALE.EN, LOCALE.ID];

export const INTL_LOCALE: Record<TLocale, string> = { [LOCALE.EN]: "en-GB", [LOCALE.ID]: "id-ID" };

export type TTranslation<T> = { readonly [K in keyof T]: string };

let current: TLocale = LOCALE.EN;

export const currentLocale = (): TLocale => current;

export const intlLocale = (): string => INTL_LOCALE[current];

export const setLocale = (locale: TLocale): void => {
	current = locale;
};

export const isLocale = (value: unknown): value is TLocale =>
	typeof value === "string" && A.includes(LOCALES, value as TLocale);

export const localized = <T extends Record<string, string>>(
	english: T,
	indonesian: TTranslation<T>,
): TTranslation<T> => {
	const catalogue = {} as TTranslation<T>;
	A.forEach(D.keys(english), (key) => {
		Object.defineProperty(catalogue, key, {
			enumerable: true,
			get: (): string => (current === LOCALE.ID ? indonesian[key] : undefined) ?? english[key] ?? String(key),
		});
	});
	return catalogue;
};
