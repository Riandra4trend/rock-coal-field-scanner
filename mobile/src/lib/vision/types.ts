export type TPixels = { width: number; height: number; channels: number; data: ArrayLike<number> };

export type TRgbImage = { width: number; height: number; data: Float64Array };

export type TGrayImage = { width: number; height: number; data: Float64Array };

export type TDeviceGuard = { mean: number[]; precision: number[][]; threshold: number; quantile: number };

export type TDeviceBundle = {
	format: string;
	model_id: string;
	model_version: string;
	onnx_sha256: string;
	feature_version: string;
	feature_count: number;
	input_size: number;
	classes: string[];
	target_coverage: number;
	thresholds: (number | null)[];
	guard: TDeviceGuard;
	offset: number[];
	scale: number[];
	coefficients: number[][];
	intercepts: number[];
};

export type TDeviceScore = { rockClass: string; probability: number };

export type TDeviceScreening = {
	modelVersion: string;
	targetCoverage: number;
	predictionSet: string[];
	scores: TDeviceScore[];
	unfamiliar: boolean;
	noClassPassed: boolean;
};
