import type { TDriftStatus } from "@/shared/domain";

export type TResidualRow = {
	sample_id: string;
	pit_block: string | null;
	lab_batch: string | null;
	reported_at: string;
	calibration_version: number | null;
	estimate: number;
	lower: number;
	upper: number;
	lab_gar: number;
	residual: number;
	inside: boolean;
};

export type THoldout = {
	groups: number;
	predictions: number;
	rmse: number | null;
	interval_coverage: number | null;
};

export type TCalibrationSummary = {
	version: number;
	fitted_at: string;
	pairs: number;
	rmse: number;
	r_squared: number;
	holdout: THoldout;
};

export type TReconciliation = {
	site_id: string;
	level: number;
	pairs: number;
	mean_residual: number | null;
	rmse: number | null;
	interval_coverage: number | null;
	residuals: TResidualRow[];
	drift: { status: TDriftStatus; window: number; count: number; hits: number | null; message: string };
	field_bias: { pairs: number; total_moisture: number | null; ash_dry: number | null };
	rock: { samples: number; in_set: number; observed: number | null; target: number };
	calibrations: TCalibrationSummary[];
};

export type TLabImport = {
	imported: number;
	updated: number;
	issues: { row: number; column: string; message: string }[];
	calibration_versions: Record<string, number | null>;
};

export type TSite = { site_id: string; samples: number; assayed: number; calibration_version: number | null };

export type THealth = {
	status: string;
	version: string;
	model: { model_version: string; onnx_sha256: string; trained_on: string };
};
