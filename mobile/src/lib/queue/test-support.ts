import type { TApiError } from "@/lib/api/errors";
import type { TSampleView } from "@/lib/api/types";
import type { TCaptureDraft } from "@/lib/queue/types";
import { FIELD_BASIS, MEDIA_TYPE, SAMPLE_STATUS } from "@/shared/domain";

export const draft = (sampleId: string, capturedAt: string): TCaptureDraft => ({
	sampleId,
	siteId: "demo-coal-pit",
	capturedAt,
	capturedBy: "Rina Kartika",
	pitBlock: "PB-05",
	location: { latitude: -0.9512, longitude: 116.7034, accuracy_m: 6 },
	photo: {
		uri: `file:///photos/${sampleId}.jpg`,
		mediaType: MEDIA_TYPE.JPEG,
		base64: null,
		width: 384,
		height: 384,
	},
	fieldProximate: { basis: FIELD_BASIS.AS_RECEIVED, total_moisture: 31.6, ash: 4.9, volatile_matter: 32.8 },
	pxrfCsv: null,
	pxrfFileName: null,
	notes: null,
	deviceScreening: null,
});

export const view = (sampleId: string): TSampleView => ({
	sample_id: sampleId,
	site_id: "demo-coal-pit",
	pit_block: "PB-05",
	captured_at: "2026-10-13T02:15:00+00:00",
	received_at: "2026-10-13T02:20:00+00:00",
	captured_by: "Rina Kartika",
	location: null,
	status: SAMPLE_STATUS.SCREENED,
	lab_batch: null,
	photo_url: null,
	disclaimer: "Indicative screening, not an assay.",
	field_proximate: null,
	rock: null,
	coal: null,
	xrf: null,
	custody: [],
	lab: null,
});

export const apiError = (code: TApiError["code"], status: number | null): TApiError => ({
	code,
	status,
	requestId: "req-test-0001",
	details: null,
});
