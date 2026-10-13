import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TErrorCode } from "@/lib/api/errors";
import type { TInterval, TSampleSummary, TSampleView } from "@/lib/api/types";
import type { TQueueItem } from "@/lib/queue/types";
import {
	SAMPLE_FILTER,
	SAMPLE_STATUS,
	SYNC_STATUS,
	type TSampleFilter,
	type TSampleStatus,
	type TSyncStatus,
} from "@/shared/domain";

export type TSampleRow = {
	key: string;
	sampleId: string;
	siteId: string;
	capturedAt: string;
	capturedBy: string | null;
	pitBlock: string | null;
	syncStatus: TSyncStatus;
	sampleStatus: TSampleStatus | null;
	topClass: string | null;
	predictionSet: string[];
	deviceSet: string[];
	gar: TInterval | null;
	flags: string[];
	photoUri: string | null;
	errorCode: TErrorCode | null;
};

const RAISED = ["borderline", "indicative", "strong"];

const raisedFlags = (view: TSampleView): string[] =>
	view.xrf
		? [
				...A.map(
					A.filter(view.xrf.flags, (flag) => A.includes(RAISED, flag.level)),
					(flag) => flag.element,
				),
			]
		: [];

export const fromServer = (
	item: TSampleSummary,
	photoUrl: (path: string | null) => string | null,
): TSampleRow => ({
	key: `server:${item.sample_id}`,
	sampleId: item.sample_id,
	siteId: item.site_id,
	capturedAt: item.captured_at,
	capturedBy: item.captured_by,
	pitBlock: item.pit_block,
	syncStatus: SYNC_STATUS.SYNCED,
	sampleStatus: item.status,
	topClass: item.top_class,
	predictionSet: item.prediction_set,
	deviceSet: [],
	gar: item.gar_kcal_per_kg,
	flags: item.raised_flags,
	photoUri: photoUrl(item.photo_url),
	errorCode: null,
});

export const fromQueue = (item: TQueueItem): TSampleRow => ({
	key: `local:${item.localId}`,
	sampleId: item.sampleId,
	siteId: item.siteId,
	capturedAt: item.capturedAt,
	capturedBy: item.capturedBy,
	pitBlock: item.pitBlock,
	syncStatus: item.status,
	sampleStatus: item.result?.status ?? null,
	topClass: item.result?.rock?.top_class ?? null,
	predictionSet: item.result?.rock?.prediction_set ?? [],
	deviceSet: item.deviceScreening?.predictionSet ?? [],
	gar: item.result?.coal?.gar_kcal_per_kg ?? null,
	flags: item.result ? raisedFlags(item.result) : [],
	photoUri: item.photo?.uri ?? null,
	errorCode: item.lastError?.code ?? null,
});

const newestFirst = (rows: readonly TSampleRow[]): readonly TSampleRow[] =>
	A.sort(rows, (left, right) => (left.capturedAt < right.capturedAt ? 1 : -1));

export const mergeRows = (
	queue: readonly TQueueItem[],
	server: readonly TSampleSummary[],
	photoUrl: (path: string | null) => string | null,
): TSampleRow[] => {
	const serverIds = A.map(server, (item) => item.sample_id);
	const local = A.map(
		A.filter(queue, (item) => item.status !== SYNC_STATUS.SYNCED || !A.includes(serverIds, item.sampleId)),
		fromQueue,
	);
	const pending = A.filter(local, (row) => row.syncStatus !== SYNC_STATUS.SYNCED);
	const settled = [
		...A.filter(local, (row) => row.syncStatus === SYNC_STATUS.SYNCED),
		...A.map(server, (item) => fromServer(item, photoUrl)),
	];
	return [...newestFirst(pending), ...newestFirst(settled)];
};

export const filterRows = (rows: readonly TSampleRow[], filter: TSampleFilter): TSampleRow[] => [
	...A.filter(rows, (row) =>
		match(filter)
			.with(SAMPLE_FILTER.ALL, () => true)
			.with(SAMPLE_FILTER.PENDING, () => row.syncStatus !== SYNC_STATUS.SYNCED)
			.with(SAMPLE_FILTER.FLAGGED, () => row.flags.length > 0)
			.with(SAMPLE_FILTER.ASSAYED, () => row.sampleStatus === SAMPLE_STATUS.ASSAYED)
			.exhaustive(),
	),
];
