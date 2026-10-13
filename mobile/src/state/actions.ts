import { A } from "@mobily/ts-belt";
import { discardFile, readBase64 } from "@/lib/files/read-file";
import { setLocale } from "@/lib/i18n/locale";
import { createQueueStore } from "@/lib/queue/create-store";
import {
	ENQUEUE_FAILURE,
	enqueue,
	recoverInterrupted,
	requeue,
	type TEnqueueResult,
} from "@/lib/queue/queue";
import { syncQueue, type TSyncReport } from "@/lib/queue/sync";
import type { TCaptureDraft, TPhotoRef, TQueueItem, TQueueStore } from "@/lib/queue/types";
import { loadSettings, saveSettings, type TSettings } from "@/lib/settings";
import { SYNC_STATUS } from "@/shared/domain";
import { appStore } from "@/state/app-state";
import { apiFor, logger, newId, settingsStorage } from "@/state/services";

let queueStore: TQueueStore | null = null;
let syncInFlight: Promise<TSyncReport | null> | null = null;

const store = async (): Promise<TQueueStore> => {
	queueStore = queueStore ?? (await createQueueStore());
	return queueStore;
};

const setQueue = (queue: TQueueItem[]): void => appStore.set((state) => ({ ...state, queue }));

export const initialize = async (): Promise<void> => {
	const settings = loadSettings(settingsStorage());
	setLocale(settings.locale);
	const queue = recoverInterrupted(await (await store()).list());
	appStore.set((state) => ({ ...state, ready: true, settings, queue }));
	logger.info("app.started", { queued: queue.length });
};

const readPhoto = async (photo: TPhotoRef): Promise<string> => photo.base64 ?? readBase64(photo.uri);

const runSync = async (force: boolean): Promise<TSyncReport | null> => {
	const { queue, settings } = appStore.get();
	appStore.set((state) => ({ ...state, syncing: true }));
	try {
		const outcome = await syncQueue(
			queue,
			{
				store: await store(),
				api: apiFor(settings.apiUrl),
				readPhoto,
				now: (): Date => new Date(),
				logger,
				onChange: setQueue,
			},
			force,
		);
		setQueue(outcome.items);
		logger.info("sync.finished", { ...outcome.report });
		return outcome.report;
	} finally {
		appStore.set((state) => ({ ...state, syncing: false, lastSyncAt: new Date().toISOString() }));
	}
};

export const syncNow = (force: boolean): Promise<TSyncReport | null> => {
	syncInFlight =
		syncInFlight ??
		runSync(force).finally((): void => {
			syncInFlight = null;
		});
	return syncInFlight;
};

const persistNew = async (item: TQueueItem): Promise<boolean> => {
	try {
		await (await store()).put(item);
		return true;
	} catch (cause) {
		logger.error("capture.storage_failed", { sampleId: item.sampleId, cause: String(cause) });
		return false;
	}
};

export const saveCapture = async (draft: TCaptureDraft): Promise<TEnqueueResult> => {
	const result = enqueue(appStore.get().queue, draft, { localId: newId(), clientCaptureId: newId() });
	if (!result.ok) {
		return result;
	}
	if (!(await persistNew(result.item))) {
		return { ok: false, reason: ENQUEUE_FAILURE.STORAGE_FULL };
	}
	setQueue(result.items);
	logger.info("capture.saved", { sampleId: draft.sampleId, hasPhoto: draft.photo !== null });
	void syncNow(false);
	return result;
};

export const retryItem = async (localId: string): Promise<void> => {
	const items = requeue(appStore.get().queue, localId);
	const item = A.find(items, (candidate) => candidate.localId === localId);
	if (item) {
		await (await store()).put(item);
	}
	setQueue(items);
	void syncNow(true);
};

const discardPhoto = async (item: TQueueItem): Promise<void> => {
	if (item.photo === null) {
		return;
	}
	await discardFile(item.photo.uri).catch((cause: unknown): void =>
		logger.warn("queue.photo_discard_failed", { sampleId: item.sampleId, cause: String(cause) }),
	);
};

export const removeSynced = async (): Promise<number> => {
	const { queue } = appStore.get();
	const synced = A.filter(queue, (item) => item.status === SYNC_STATUS.SYNCED);
	const queueStorage = await store();
	for (const item of synced) {
		await queueStorage.remove(item.localId);
		await discardPhoto(item);
	}
	setQueue([...A.reject(queue, (item) => item.status === SYNC_STATUS.SYNCED)]);
	return synced.length;
};

export const updateSettings = (settings: TSettings): TSettings => {
	const saved = saveSettings(settingsStorage(), settings);
	setLocale(saved.locale);
	appStore.set((state) => ({ ...state, settings: saved }));
	return saved;
};

export const setScannedId = (scannedId: string | null): void =>
	appStore.set((state) => ({ ...state, scannedId }));
