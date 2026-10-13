import type { TCustodyEvent, TFieldBasis, TFlagLevel, TMediaType, TSampleStatus } from "@/shared/domain";

export type TInterval = { estimate: number; lower: number; upper: number };

export type TGeoPoint = { latitude: number; longitude: number; accuracy_m: number | null };

export type TFieldProximate = {
	basis: TFieldBasis;
	total_moisture: number;
	air_dried_moisture?: number | null;
	ash: number;
	volatile_matter: number;
	fixed_carbon?: number | null;
	total_sulfur?: number | null;
};

export type TClassScore = { rock_class: string; probability: number };

export type TRockScreening = {
	model_version: string;
	target_coverage: number;
	prediction_set: string[];
	top_class: string;
	scores: TClassScore[];
	unfamiliar_photo: boolean;
	no_class_passed?: boolean;
	quality_hints: string[];
	notes: string[];
};

export type TCoalRank = {
	at_estimate: string[];
	candidates: string[];
	fixed_carbon_dmmf: number;
	moist_mmf_btu_per_lb: TInterval | null;
	bed_moisture: number;
	bed_moisture_source: string;
	sulfur_source: string;
};

export type TCoalEstimate = {
	level: number;
	calibration: { version: number; pairs: number; rmse_kcal_per_kg: number; r_squared: number } | null;
	proximate_dry: { ash: number; volatile_matter: number; fixed_carbon: number; volatile_matter_daf: number };
	gar_kcal_per_kg: TInterval | null;
	gad_kcal_per_kg: TInterval | null;
	gcv_dry_kcal_per_kg: TInterval | null;
	gcv_daf_kcal_per_kg: TInterval | null;
	nar_kcal_per_kg: TInterval | null;
	gar_mj_per_kg: TInterval | null;
	rank: TCoalRank | null;
	notes: string[];
	unavailable_reason: string | null;
};

export type TElementFlag = {
	element: string;
	level: TFlagLevel;
	threshold_ppm: number;
	max_ppm: number | null;
	error_ppm: number | null;
	lod_ppm: number | null;
	readings: number;
	readings_above: number;
	note: string | null;
};

export type TXrfSummary = {
	readings: number;
	surfaces: string[];
	flags: TElementFlag[];
	recommendations: string[];
	caveats: string[];
};

export type TCustody = { event: TCustodyEvent; at: string; actor: string | null; detail: string | null };

export type TLabComparison = {
	lab_name: string | null;
	lab_batch: string | null;
	reported_at: string;
	coal: {
		lab_gar_kcal_per_kg: number;
		estimate: TInterval;
		residual_kcal_per_kg: number;
		inside_interval: boolean;
		calibration_version: number | null;
	} | null;
	minerals: { element: string; pxrf_max_ppm: number | null; assay_ppm: number; method: string }[];
	lithology: string | null;
	lithology_in_set: boolean | null;
};

export type TSampleView = {
	sample_id: string;
	site_id: string;
	pit_block: string | null;
	captured_at: string;
	received_at: string;
	captured_by: string | null;
	location: TGeoPoint | null;
	status: TSampleStatus;
	lab_batch: string | null;
	photo_url: string | null;
	disclaimer: string;
	field_proximate: TFieldProximate | null;
	rock: TRockScreening | null;
	coal: TCoalEstimate | null;
	xrf: TXrfSummary | null;
	custody: TCustody[];
	lab: TLabComparison | null;
};

export type TSampleSummary = {
	sample_id: string;
	site_id: string;
	pit_block: string | null;
	captured_at: string;
	captured_by: string | null;
	status: TSampleStatus;
	top_class: string | null;
	prediction_set: string[];
	gar_kcal_per_kg: TInterval | null;
	raised_flags: string[];
	photo_url: string | null;
};

export type TSampleList = { items: TSampleSummary[]; count: number };

export type TSampleSubmission = {
	sample_id: string;
	client_capture_id: string;
	site_id: string;
	captured_at: string;
	captured_by: string | null;
	pit_block: string | null;
	location: TGeoPoint | null;
	photo: { media_type: TMediaType; data_base64: string } | null;
	field_proximate: TFieldProximate | null;
	pxrf_csv: string | null;
	notes: string | null;
};
