import { A } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import type { TInterval } from "@/lib/api/types";
import { intlLocale } from "@/lib/i18n/locale";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { DEFAULTS } from "@/shared/config";

const PPM_PER_PERCENT = 10_000;
const WHOLE_PPM = 10;
const DEGREE = String.fromCharCode(0xb0);

const numberFormat = (digits: number): Intl.NumberFormat =>
	new Intl.NumberFormat(intlLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const formatNumber = (value: number | null | undefined, digits = 0): string =>
	match(value)
		.with(P.number, (present) => numberFormat(digits).format(present))
		.otherwise(() => COMMON_MESSAGE.NOT_SET);

export const formatWithUnit = (value: number | null | undefined, unit: string, digits = 0): string =>
	value === null || value === undefined ? COMMON_MESSAGE.NOT_SET : `${formatNumber(value, digits)} ${unit}`;

export const formatInterval = (interval: TInterval | null, digits = 0): string =>
	interval === null
		? COMMON_MESSAGE.NOT_SET
		: `${formatNumber(interval.lower, digits)} ${COMMON_MESSAGE.TO} ${formatNumber(interval.upper, digits)}`;

export const formatPercent = (fraction: number | null | undefined, digits = 0): string =>
	fraction === null || fraction === undefined
		? COMMON_MESSAGE.NOT_SET
		: `${formatNumber(fraction * 100, digits)}%`;

const roundTo = (value: number, digits: number): number => Number(value.toFixed(digits)) || 0;

const signed = (rounded: number, digits: number): string =>
	rounded > 0 ? `+${formatNumber(rounded, digits)}` : formatNumber(rounded, digits);

export const formatSigned = (value: number | null | undefined, digits = 0): string =>
	match(value)
		.with(P.number, (present) => signed(roundTo(present, digits), digits))
		.otherwise(() => COMMON_MESSAGE.NOT_SET);

const dateTimeFormat = (): Intl.DateTimeFormat =>
	new Intl.DateTimeFormat(intlLocale(), {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
		timeZone: DEFAULTS.TIME_ZONE,
	});

const dateFormat = (): Intl.DateTimeFormat =>
	new Intl.DateTimeFormat(intlLocale(), {
		day: "2-digit",
		month: "short",
		year: "numeric",
		timeZone: DEFAULTS.TIME_ZONE,
	});

export const formatDateTime = (iso: string | null | undefined): string =>
	iso ? `${dateTimeFormat().format(new Date(iso))} ${COMMON_MESSAGE.WIB}` : COMMON_MESSAGE.NOT_SET;

export const formatDate = (iso: string | null | undefined): string =>
	iso ? dateFormat().format(new Date(iso)) : COMMON_MESSAGE.NOT_SET;

const hemisphere = (value: number, positive: string, negative: string): string =>
	`${formatNumber(Math.abs(value), 5)}${DEGREE} ${value >= 0 ? positive : negative}`;

export const formatCoordinate = (latitude: number, longitude: number): string =>
	`${hemisphere(latitude, COMMON_MESSAGE.NORTH, COMMON_MESSAGE.SOUTH)}, ${hemisphere(longitude, COMMON_MESSAGE.EAST, COMMON_MESSAGE.WEST)}`;

export const formatConcentration = (ppm: number | null | undefined): string =>
	match(ppm)
		.with(P.number.gte(PPM_PER_PERCENT), (value) => `${formatNumber(value / PPM_PER_PERCENT, 2)}%`)
		.with(P.number.lt(WHOLE_PPM), (value) => `${formatNumber(value, 1)} ${COMMON_MESSAGE.PPM}`)
		.with(P.number, (value) => `${formatNumber(value)} ${COMMON_MESSAGE.PPM}`)
		.otherwise(() => COMMON_MESSAGE.NOT_SET);

export const joinParts = (parts: readonly (string | null | undefined)[], separator: string): string =>
	A.join(
		A.filter(parts, (part): part is string => typeof part === "string" && part !== ""),
		separator,
	);

export const fillTemplate = (template: string, values: Record<string, string | number>): string =>
	template.replace(/\{(\w+)\}/g, (whole: string, key: string): string =>
		key in values ? String(values[key]) : whole,
	);
