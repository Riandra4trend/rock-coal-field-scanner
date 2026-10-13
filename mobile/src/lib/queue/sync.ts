import { A } from "@mobily/ts-belt";
import type { TApiClient } from "@/lib/api/client";
import type { TSampleSubmission } from "@/lib/api/types";
import type { TLogger } from "@/lib/logger";
import { dueItems, markFailed, markSynced, markSyncing } from "@/lib/queue/queue";
import type { TPhotoRef, TQueueItem, TQueueStore } from "@/lib/queue/types";
import { SYNC_STATUS } from "@/shared/domain";

export type TSyncDeps = {
	store: TQueueStore;
	api: Pick<TApiClient, "submitSample">;
	readPhoto: (photo: TPhotoRef) => Promise<string>;
	now: () => Date;
	logger: TLogger;
	onChange: (items: TQueueItem[]) => void;
};

export type TSyncReport = { attempted: number; synced: number; waiting: number; rejected: number };

export const toSubmission = (item: TQueueItem, photoBase64: string | null): TSampleSubmission => ({
	sample_id: item.sampleId,
	client_capture_id: item.clientCaptureId,
	site_id: item.siteId,
	captured_at: item.capturedAt,
	captured_by: item.capturedBy,
	pit_block: item.pitBlock,
	location: item.location,
	photo: item.photo && photoBase64 ? { media_type: item.photo.mediaType, data_base64: photoBase64 } : null,
	field_proximate: item.fieldProximate,
	pxrf_csv: item.pxrfCsv,
	notes: item.notes,
});

const persist = async (store: TQueueStore, items: TQueueItem[], localId: string): Promise<void> => {
	const item = A.find(items, (candidate) => candidate.localId === localId);
	if (item) {
		await store.put(item);
	}
};

export const syncQueue = async (
	start: readonly TQueueItem[],
	deps: TSyncDeps,
	force: boolean,
): Promise<{ items: TQueueItem[]; report: TSyncReport }> => {
	let items = [...start];
	const report: TSyncReport = { attempted: 0, synced: 0, waiting: 0, rejected: 0 };
	for (const due of dueItems(items, deps.now(), force)) {
		report.attempted += 1;
		items = markSyncing(items, due.localId);
		deps.onChange(items);
		const photo = due.photo ? await deps.readPhoto(due.photo) : null;
		const result = await deps.api.submitSample(toSubmission(due, photo));
		items = result.ok
			? markSynced(items, due.localId, result.data, deps.now())
			: markFailed(items, due.localId, result.error, deps.now());
		await persist(deps.store, items, due.localId);
		deps.onChange(items);
		const status = A.find(items, (item) => item.localId === due.localId)?.status;
		report.synced += status === SYNC_STATUS.SYNCED ? 1 : 0;
		report.waiting += status === SYNC_STATUS.WAITING ? 1 : 0;
		report.rejected += status === SYNC_STATUS.REJECTED ? 1 : 0;
		if (status === SYNC_STATUS.WAITING) {
			deps.logger.info("sync.paused", { sampleId: due.sampleId, attempts: due.attempts + 1 });
			break;
		}
	}
	return { items, report };
};
