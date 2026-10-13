import type { TApiError } from "@/lib/api/errors";
import type { TFieldProximate, TGeoPoint, TSampleView } from "@/lib/api/types";
import type { TDeviceScreening } from "@/lib/vision/types";
import type { TMediaType, TSyncStatus } from "@/shared/domain";

export type TPhotoRef = {
	uri: string;
	mediaType: TMediaType;
	base64: string | null;
	width: number;
	height: number;
};

export type TCaptureDraft = {
	sampleId: string;
	siteId: string;
	capturedAt: string;
	capturedBy: string | null;
	pitBlock: string | null;
	location: TGeoPoint | null;
	photo: TPhotoRef | null;
	fieldProximate: TFieldProximate | null;
	pxrfCsv: string | null;
	pxrfFileName: string | null;
	notes: string | null;
	deviceScreening: TDeviceScreening | null;
};

export type TQueueItem = TCaptureDraft & {
	localId: string;
	clientCaptureId: string;
	status: TSyncStatus;
	attempts: number;
	nextAttemptAt: string | null;
	lastError: TApiError | null;
	syncedAt: string | null;
	result: TSampleView | null;
};

export type TQueueStore = {
	list: () => Promise<TQueueItem[]>;
	put: (item: TQueueItem) => Promise<void>;
	remove: (localId: string) => Promise<void>;
};

export type TQueueCounts = {
	queued: number;
	syncing: number;
	waiting: number;
	rejected: number;
	synced: number;
};
