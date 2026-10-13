import { A } from "@mobily/ts-belt";
import { useMemo, useState } from "react";
import { filterRows, mergeRows, type TSampleRow } from "@/features/samples/sample-rows";
import { useApi, useAppState } from "@/hooks/use-app-state";
import { REMOTE_STATUS, useRemote } from "@/hooks/use-remote";
import type { TApiError } from "@/lib/api/errors";
import { countByStatus, pendingCount } from "@/lib/queue/queue";
import { SAMPLE_FILTER, type TSampleFilter } from "@/shared/domain";
import { syncNow } from "@/state/actions";

export type TSamplesView = {
	rows: TSampleRow[];
	total: number;
	pending: number;
	filter: TSampleFilter;
	setFilter: (filter: string) => void;
	syncing: boolean;
	lastSyncAt: string | null;
	loading: boolean;
	serverError: TApiError | null;
	sync: () => void;
};

const FILTERS: readonly string[] = [
	SAMPLE_FILTER.ALL,
	SAMPLE_FILTER.PENDING,
	SAMPLE_FILTER.FLAGGED,
	SAMPLE_FILTER.ASSAYED,
];

const toFilter = (value: string): TSampleFilter =>
	A.includes(FILTERS, value) ? (value as TSampleFilter) : SAMPLE_FILTER.ALL;

export const useSamples = (): TSamplesView => {
	const api = useApi();
	const queue = useAppState((state) => state.queue);
	const syncing = useAppState((state) => state.syncing);
	const lastSyncAt = useAppState((state) => state.lastSyncAt);
	const siteId = useAppState((state) => state.settings.siteId);
	const [filter, setFilter] = useState<TSampleFilter>(SAMPLE_FILTER.ALL);
	const { state, reload } = useRemote(() => api.listSamples(siteId), `${siteId}:${lastSyncAt ?? ""}`);
	const serverItems = state.data?.items;
	const rows = useMemo(() => mergeRows(queue, serverItems ?? [], api.photoUrl), [queue, serverItems, api]);
	return {
		rows: filterRows(rows, filter),
		total: rows.length,
		pending: pendingCount(countByStatus(queue)),
		filter,
		setFilter: (value): void => setFilter(toFilter(value)),
		syncing,
		lastSyncAt,
		loading: state.status === REMOTE_STATUS.LOADING && state.data === null,
		serverError: state.status === REMOTE_STATUS.FAILURE ? state.error : null,
		sync: (): void => {
			syncNow(true).finally(reload);
		},
	};
};
