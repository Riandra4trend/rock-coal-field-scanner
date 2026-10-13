import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { isTransient, type TApiError } from "@/lib/api/errors";
import type { TSampleView } from "@/lib/api/types";
import type { TCaptureDraft, TQueueCounts, TQueueItem } from "@/lib/queue/types";
import { BACKOFF_MS } from "@/shared/config";
import { SYNC_STATUS } from "@/shared/domain";

export const ENQUEUE_FAILURE = { DUPLICATE_ID: "duplicate_id", STORAGE_FULL: "storage_full" } as const;
export type TEnqueueFailure = (typeof ENQUEUE_FAILURE)[keyof typeof ENQUEUE_FAILURE];
export type TEnqueueResult =
	| { ok: true; items: TQueueItem[]; item: TQueueItem }
	| { ok: false; reason: TEnqueueFailure };

export type TIdentity = { localId: string; clientCaptureId: string };

export const isUnsent = (item: TQueueItem): boolean => item.status !== SYNC_STATUS.SYNCED;

export const enqueue = (
	items: readonly TQueueItem[],
	draft: TCaptureDraft,
	identity: TIdentity,
): TEnqueueResult => {
	const clash = A.some(items, (item) => item.sampleId === draft.sampleId && isUnsent(item));
	if (clash) {
		return { ok: false, reason: ENQUEUE_FAILURE.DUPLICATE_ID };
	}
	const item: TQueueItem = {
		...draft,
		...identity,
		status: SYNC_STATUS.QUEUED,
		attempts: 0,
		nextAttemptAt: null,
		lastError: null,
		syncedAt: null,
		result: null,
	};
	return { ok: true, items: [...items, item], item };
};

export const backoffMs = (attempts: number): number =>
	BACKOFF_MS[Math.min(Math.max(attempts, 1), BACKOFF_MS.length) - 1] ?? BACKOFF_MS[0];

export const isDue = (item: TQueueItem, now: Date, force: boolean): boolean =>
	match(item.status)
		.with(SYNC_STATUS.QUEUED, () => true)
		.with(
			SYNC_STATUS.WAITING,
			() => force || item.nextAttemptAt === null || new Date(item.nextAttemptAt) <= now,
		)
		.otherwise(() => false);

export const dueItems = (items: readonly TQueueItem[], now: Date, force: boolean): readonly TQueueItem[] =>
	A.sortBy(
		A.filter(items, (item) => isDue(item, now, force)),
		(item) => item.capturedAt,
	);

const update = (
	items: readonly TQueueItem[],
	localId: string,
	change: (item: TQueueItem) => TQueueItem,
): TQueueItem[] => [...A.map(items, (item) => (item.localId === localId ? change(item) : item))];

export const markSyncing = (items: readonly TQueueItem[], localId: string): TQueueItem[] =>
	update(items, localId, (item) => ({ ...item, status: SYNC_STATUS.SYNCING }));

export const markSynced = (
	items: readonly TQueueItem[],
	localId: string,
	result: TSampleView,
	now: Date,
): TQueueItem[] =>
	update(items, localId, (item) => ({
		...item,
		status: SYNC_STATUS.SYNCED,
		result,
		lastError: null,
		nextAttemptAt: null,
		syncedAt: now.toISOString(),
		photo: item.photo ? { ...item.photo, base64: null } : null,
	}));

export const markFailed = (
	items: readonly TQueueItem[],
	localId: string,
	error: TApiError,
	now: Date,
): TQueueItem[] =>
	update(items, localId, (item) => {
		const attempts = item.attempts + 1;
		return isTransient(error)
			? {
					...item,
					status: SYNC_STATUS.WAITING,
					attempts,
					lastError: error,
					nextAttemptAt: new Date(now.getTime() + backoffMs(attempts)).toISOString(),
				}
			: { ...item, status: SYNC_STATUS.REJECTED, attempts, lastError: error, nextAttemptAt: null };
	});

export const requeue = (items: readonly TQueueItem[], localId: string): TQueueItem[] =>
	update(items, localId, (item) => ({ ...item, status: SYNC_STATUS.QUEUED, nextAttemptAt: null }));

export const countByStatus = (items: readonly TQueueItem[]): TQueueCounts => ({
	queued: A.filter(items, (item) => item.status === SYNC_STATUS.QUEUED).length,
	syncing: A.filter(items, (item) => item.status === SYNC_STATUS.SYNCING).length,
	waiting: A.filter(items, (item) => item.status === SYNC_STATUS.WAITING).length,
	rejected: A.filter(items, (item) => item.status === SYNC_STATUS.REJECTED).length,
	synced: A.filter(items, (item) => item.status === SYNC_STATUS.SYNCED).length,
});

export const pendingCount = (counts: TQueueCounts): number =>
	counts.queued + counts.syncing + counts.waiting + counts.rejected;

export const recoverInterrupted = (items: readonly TQueueItem[]): TQueueItem[] => [
	...A.map(items, (item) =>
		item.status === SYNC_STATUS.SYNCING ? { ...item, status: SYNC_STATUS.QUEUED } : item,
	),
];
