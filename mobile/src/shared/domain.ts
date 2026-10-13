export const SYNC_STATUS = {
	QUEUED: "queued",
	SYNCING: "syncing",
	SYNCED: "synced",
	WAITING: "waiting",
	REJECTED: "rejected",
} as const;
export type TSyncStatus = (typeof SYNC_STATUS)[keyof typeof SYNC_STATUS];

export const SAMPLE_STATUS = {
	SCREENED: "screened",
	DISPATCHED: "dispatched",
	ASSAYED: "assayed",
} as const;
export type TSampleStatus = (typeof SAMPLE_STATUS)[keyof typeof SAMPLE_STATUS];

export const FIELD_BASIS = {
	AS_RECEIVED: "ar",
	AIR_DRIED: "ad",
} as const;
export type TFieldBasis = (typeof FIELD_BASIS)[keyof typeof FIELD_BASIS];

export const FLAG_LEVEL = {
	NOT_DETECTED: "not_detected",
	INCONCLUSIVE: "inconclusive",
	BACKGROUND: "background",
	BORDERLINE: "borderline",
	INDICATIVE: "indicative",
	STRONG: "strong",
} as const;
export type TFlagLevel = (typeof FLAG_LEVEL)[keyof typeof FLAG_LEVEL];

export const DRIFT_STATUS = {
	OK: "ok",
	DRIFT: "drift",
	INSUFFICIENT: "insufficient",
} as const;
export type TDriftStatus = (typeof DRIFT_STATUS)[keyof typeof DRIFT_STATUS];

export const CUSTODY_EVENT = {
	CAPTURED: "captured",
	SYNCED: "synced",
	DISPATCHED: "dispatched",
	ASSAY_REPORTED: "assay_reported",
} as const;
export type TCustodyEvent = (typeof CUSTODY_EVENT)[keyof typeof CUSTODY_EVENT];

export const SAMPLE_FILTER = {
	ALL: "all",
	PENDING: "pending",
	FLAGGED: "flagged",
	ASSAYED: "assayed",
} as const;
export type TSampleFilter = (typeof SAMPLE_FILTER)[keyof typeof SAMPLE_FILTER];

export const MEDIA_TYPE = {
	JPEG: "image/jpeg",
	PNG: "image/png",
	WEBP: "image/webp",
	CSV: "text/csv",
} as const;
export type TMediaType = (typeof MEDIA_TYPE)[keyof typeof MEDIA_TYPE];

export const SAMPLE_ID_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,31}$/;
export const SITE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
