export const ROUTE = {
	CAPTURE: "/",
	SAMPLES: "/samples",
	LAB: "/lab",
	SETTINGS: "/settings",
	SCAN: "/scan",
} as const;

export const sampleRoute = (sampleId: string): string => `${ROUTE.SAMPLES}/${encodeURIComponent(sampleId)}`;

export const API_PATH = {
	HEALTH: "/health",
	SAMPLES: "/v1/samples",
	LAB_RESULTS: "/v1/lab-results",
	RECONCILIATION: "/v1/reconciliation",
	SITES: "/v1/sites",
} as const;

export const STORAGE_KEY = {
	QUEUE: "field-scanner.queue.v1",
	SETTINGS: "field-scanner.settings.v1",
} as const;

export const DEFAULTS = {
	API_URL: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000",
	SITE_ID: "demo-coal-pit",
	TIME_ZONE: "Asia/Jakarta",
	REQUEST_TIMEOUT_MS: 15_000,
	AUTO_SYNC_MS: 30_000,
	DATABASE: "field-scanner.db",
	SERVICE: "field-scanner-mobile",
} as const;

export const SITE = {
	COAL: "demo-coal-pit",
	MINERAL: "demo-prospect",
} as const;
export type TSiteId = (typeof SITE)[keyof typeof SITE];

export const BACKOFF_MS = [30_000, 60_000, 120_000, 300_000, 900_000] as const;
