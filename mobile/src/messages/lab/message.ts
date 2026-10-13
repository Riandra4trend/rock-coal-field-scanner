import { localized } from "@/lib/i18n/locale";
import { DRIFT_LABEL_ID, LAB_MESSAGE_ID } from "@/messages/lab/message.id";

export const LAB_MESSAGE_EN = {
	TITLE: "Lab reconciliation",
	SUBTITLE: "Field estimates against laboratory results, matched by sample ID.",
	IMPORT: "Import lab results",
	IMPORTING: "Importing",
	IMPORT_DONE: "{imported} new and {updated} updated results. Calibration is now v{version}.",
	IMPORT_DONE_NO_REFIT: "{imported} new and {updated} updated results.",
	IMPORT_ISSUES: "{count} rows were skipped. First: row {row}, {column}: {message}",
	PAIRS: "Field-to-lab pairs",
	COVERAGE: "Inside stated intervals",
	TARGET: "target {level}",
	RMSE: "RMSE, estimate minus lab",
	MEAN_RESIDUAL: "Mean residual",
	DRIFT_TITLE: "Calibration drift check",
	DRIFT_WINDOW: "Last {count} lab results",
	CHART_TITLE: "Estimate minus lab GAR, in report order",
	CHART_INSIDE: "Lab value inside the interval",
	CHART_OUTSIDE: "Outside the interval",
	CHART_INTERVAL: "Interval half-width",
	CALIBRATIONS_TITLE: "Calibration versions",
	CALIBRATION_ROW: "{pairs} pairs, RMSE {rmse} kcal/kg",
	HOLDOUT: "Held-out pit blocks: {coverage} inside, RMSE {rmse}",
	CURRENT: "Current",
	FIELD_BIAS_TITLE: "Field kit against the lab",
	MOISTURE_BIAS: "Total moisture",
	ASH_BIAS: "Ash, dry basis",
	BIAS_VALUE: "{value} points, field minus lab",
	VERSION: "v{version}",
	ESTIMATE_VS_LAB: "{estimate} vs lab {lab}",
	ROCK_TITLE: "Prediction sets against logged lithology",
	ROCK_BODY: "{inSet} of {samples} logged samples had their lithology in the prediction set.",
	RESIDUALS_TITLE: "Latest pairs",
	EMPTY_TITLE: "No lab results yet",
	EMPTY_BODY:
		"Import the laboratory CSV to compare calorific estimates with assays. Mineral assays show on each sample.",
} as const;

export const DRIFT_LABEL_EN = {
	ok: "No drift",
	drift: "Possible drift",
	insufficient: "Too few results",
} as const;

export const LAB_MESSAGE = localized(LAB_MESSAGE_EN, LAB_MESSAGE_ID);
export const DRIFT_LABEL = localized(DRIFT_LABEL_EN, DRIFT_LABEL_ID);
