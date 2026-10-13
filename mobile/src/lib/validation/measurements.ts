import { A, D } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import type { TFieldProximate } from "@/lib/api/types";
import { FIELD_BASIS, type TFieldBasis } from "@/shared/domain";

export const MEASUREMENT_FIELD = {
	TOTAL_MOISTURE: "totalMoisture",
	AIR_DRIED_MOISTURE: "airDriedMoisture",
	ASH: "ash",
	VOLATILE_MATTER: "volatileMatter",
	FIXED_CARBON: "fixedCarbon",
	TOTAL_SULFUR: "totalSulfur",
} as const;
export type TMeasurementField = (typeof MEASUREMENT_FIELD)[keyof typeof MEASUREMENT_FIELD];

export const MEASUREMENT_ERROR = {
	REQUIRED: "required",
	NOT_A_NUMBER: "not_a_number",
	RANGE: "range",
	EXCEEDS_100: "exceeds_100",
	NOT_CLOSED: "not_closed",
} as const;
export type TMeasurementError = (typeof MEASUREMENT_ERROR)[keyof typeof MEASUREMENT_ERROR];

export type TMeasurementInput = { basis: TFieldBasis } & Record<TMeasurementField, string>;

export type TMeasurementErrors = Partial<Record<TMeasurementField, TMeasurementError>>;

export type TMeasurementResult =
	| { ok: true; value: TFieldProximate | null; fixedCarbon: number | null }
	| { ok: false; errors: TMeasurementErrors; fixedCarbon: number | null };

const PERCENT = 100;
const SULFUR_MAX = 20;
export const CLOSURE_TOLERANCE = 0.5;

export const parseDecimal = (text: string): number | null => {
	const cleaned = text.trim().replace(",", ".");
	if (cleaned === "") {
		return null;
	}
	const value = Number(cleaned);
	return Number.isFinite(value) ? value : Number.NaN;
};

const difference = (moisture: number, ash: number, volatileMatter: number): number =>
	PERCENT - moisture - ash - volatileMatter;

export const fixedCarbonByDifference = (moisture: number, ash: number, volatileMatter: number): number =>
	Math.round(difference(moisture, ash, volatileMatter) * 10) / 10;

export const closes = (proximate: TFieldProximate, moisture: number): boolean =>
	proximate.fixed_carbon === null ||
	proximate.fixed_carbon === undefined ||
	Math.abs(proximate.fixed_carbon - difference(moisture, proximate.ash, proximate.volatile_matter)) <=
		CLOSURE_TOLERANCE;

const fieldError = (text: string, required: boolean, max: number): TMeasurementError | null => {
	const value = parseDecimal(text);
	return match(value)
		.with(null, () => (required ? MEASUREMENT_ERROR.REQUIRED : null))
		.when(Number.isNaN, () => MEASUREMENT_ERROR.NOT_A_NUMBER)
		.when(
			(present) => present < 0 || present >= max,
			() => MEASUREMENT_ERROR.RANGE,
		)
		.otherwise(() => null);
};

const isBlank = (input: TMeasurementInput): boolean =>
	A.every(D.values(MEASUREMENT_FIELD), (field) => input[field].trim() === "");

const fieldErrors = (input: TMeasurementInput): TMeasurementErrors => {
	const airDried = input.basis === FIELD_BASIS.AIR_DRIED;
	const checks: [TMeasurementField, TMeasurementError | null][] = [
		[MEASUREMENT_FIELD.TOTAL_MOISTURE, fieldError(input.totalMoisture, true, PERCENT)],
		[MEASUREMENT_FIELD.AIR_DRIED_MOISTURE, fieldError(input.airDriedMoisture, airDried, PERCENT)],
		[MEASUREMENT_FIELD.ASH, fieldError(input.ash, true, PERCENT)],
		[MEASUREMENT_FIELD.VOLATILE_MATTER, fieldError(input.volatileMatter, true, PERCENT)],
		[MEASUREMENT_FIELD.FIXED_CARBON, fieldError(input.fixedCarbon, false, PERCENT)],
		[MEASUREMENT_FIELD.TOTAL_SULFUR, fieldError(input.totalSulfur, false, SULFUR_MAX)],
	];
	return D.fromPairs(A.filter(checks, ([, error]) => error !== null)) as TMeasurementErrors;
};

const toProximate = (input: TMeasurementInput): TFieldProximate => ({
	basis: input.basis,
	total_moisture: parseDecimal(input.totalMoisture) ?? 0,
	air_dried_moisture: parseDecimal(input.airDriedMoisture),
	ash: parseDecimal(input.ash) ?? 0,
	volatile_matter: parseDecimal(input.volatileMatter) ?? 0,
	fixed_carbon: parseDecimal(input.fixedCarbon),
	total_sulfur: parseDecimal(input.totalSulfur),
});

export const validateMeasurements = (input: TMeasurementInput): TMeasurementResult => {
	if (isBlank(input)) {
		return { ok: true, value: null, fixedCarbon: null };
	}
	const errors = fieldErrors(input);
	if (!D.isEmpty(errors)) {
		return { ok: false, errors, fixedCarbon: null };
	}
	const value = toProximate(input);
	const moisture =
		input.basis === FIELD_BASIS.AIR_DRIED ? (value.air_dried_moisture ?? 0) : value.total_moisture;
	const fixedCarbon = fixedCarbonByDifference(moisture, value.ash, value.volatile_matter);
	return match({ fixedCarbon, closed: closes(value, moisture) })
		.with(
			{ fixedCarbon: P.number.lt(0) },
			(): TMeasurementResult => ({
				ok: false,
				errors: { [MEASUREMENT_FIELD.VOLATILE_MATTER]: MEASUREMENT_ERROR.EXCEEDS_100 },
				fixedCarbon,
			}),
		)
		.with(
			{ closed: false },
			(): TMeasurementResult => ({
				ok: false,
				errors: { [MEASUREMENT_FIELD.FIXED_CARBON]: MEASUREMENT_ERROR.NOT_CLOSED },
				fixedCarbon,
			}),
		)
		.otherwise((): TMeasurementResult => ({ ok: true, value, fixedCarbon }));
};
