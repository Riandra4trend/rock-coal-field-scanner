import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TCoalEstimate, TFieldProximate, TInterval } from "@/lib/api/types";
import { fillTemplate, formatInterval, formatNumber } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { FIELD_BASIS } from "@/shared/domain";

export type TScale = { min: number; max: number };
export type TBasisRow = { label: string; value: string };

const PADDING = 0.35;
const KCAL_DIGITS = 0;
const MJ_DIGITS = 1;
const PERCENT_DIGITS = 1;

export const scaleFor = (interval: TInterval, marker: number | null): TScale => {
	const low = Math.min(interval.lower, marker ?? interval.lower);
	const high = Math.max(interval.upper, marker ?? interval.upper);
	const pad = (high - low) * PADDING;
	return { min: low - pad, max: high + pad };
};

export const kcalRange = (interval: TInterval | null): string =>
	interval
		? `${formatInterval(interval, KCAL_DIGITS)} ${COMMON_MESSAGE.KCAL_PER_KG}`
		: COMMON_MESSAGE.NOT_SET;

export const basisRows = (coal: TCoalEstimate): TBasisRow[] => {
	const rows: [string, TInterval | null, string, number][] = [
		[RESULT_MESSAGE.GAD, coal.gad_kcal_per_kg, COMMON_MESSAGE.KCAL_PER_KG, KCAL_DIGITS],
		[RESULT_MESSAGE.NAR, coal.nar_kcal_per_kg, COMMON_MESSAGE.KCAL_PER_KG, KCAL_DIGITS],
		[RESULT_MESSAGE.DRY, coal.gcv_dry_kcal_per_kg, COMMON_MESSAGE.KCAL_PER_KG, KCAL_DIGITS],
		[RESULT_MESSAGE.DAF, coal.gcv_daf_kcal_per_kg, COMMON_MESSAGE.KCAL_PER_KG, KCAL_DIGITS],
		[RESULT_MESSAGE.MJ, coal.gar_mj_per_kg, COMMON_MESSAGE.MJ_PER_KG, MJ_DIGITS],
	];
	return [
		...A.filterMap(rows, ([label, interval, unit, digits]) =>
			interval ? { label, value: `${formatInterval(interval, digits)} ${unit}` } : undefined,
		),
	];
};

const percent = (value: number | null | undefined): string => formatNumber(value, PERCENT_DIGITS);

export const fieldSummary = (field: TFieldProximate): string =>
	match(field.basis)
		.with(FIELD_BASIS.AS_RECEIVED, () =>
			fillTemplate(RESULT_MESSAGE.FIELD_SUMMARY_AR, {
				moisture: percent(field.total_moisture),
				ash: percent(field.ash),
				volatile: percent(field.volatile_matter),
			}),
		)
		.with(FIELD_BASIS.AIR_DRIED, () =>
			fillTemplate(RESULT_MESSAGE.FIELD_SUMMARY_AD, {
				moisture: percent(field.air_dried_moisture),
				ash: percent(field.ash),
				volatile: percent(field.volatile_matter),
				total: percent(field.total_moisture),
			}),
		)
		.exhaustive();
