import { D } from "@mobily/ts-belt";
import { useMemo, useState } from "react";
import {
	MEASUREMENT_FIELD,
	type TMeasurementField,
	type TMeasurementInput,
	type TMeasurementResult,
	validateMeasurements,
} from "@/lib/validation/measurements";
import { FIELD_BASIS, type TFieldBasis } from "@/shared/domain";

const EMPTY: TMeasurementInput = {
	basis: FIELD_BASIS.AS_RECEIVED,
	[MEASUREMENT_FIELD.TOTAL_MOISTURE]: "",
	[MEASUREMENT_FIELD.AIR_DRIED_MOISTURE]: "",
	[MEASUREMENT_FIELD.ASH]: "",
	[MEASUREMENT_FIELD.VOLATILE_MATTER]: "",
	[MEASUREMENT_FIELD.FIXED_CARBON]: "",
	[MEASUREMENT_FIELD.TOTAL_SULFUR]: "",
};

export type TMeasurementsHandle = {
	input: TMeasurementInput;
	result: TMeasurementResult;
	setField: (field: TMeasurementField, value: string) => void;
	setBasis: (basis: string) => void;
	clear: () => void;
};

const toBasis = (value: string): TFieldBasis =>
	value === FIELD_BASIS.AIR_DRIED ? FIELD_BASIS.AIR_DRIED : FIELD_BASIS.AS_RECEIVED;

export const useMeasurements = (): TMeasurementsHandle => {
	const [input, setInput] = useState<TMeasurementInput>(EMPTY);
	const result = useMemo((): TMeasurementResult => validateMeasurements(input), [input]);
	return {
		input,
		result,
		setField: (field, value): void => setInput((current) => D.set(current, field, value)),
		setBasis: (basis): void => setInput((current) => ({ ...current, basis: toBasis(basis) })),
		clear: (): void => setInput((current) => ({ ...EMPTY, basis: current.basis })),
	};
};
