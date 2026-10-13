import { A } from "@mobily/ts-belt";
import { useState } from "react";
import { useApi, useAppState } from "@/hooks/use-app-state";
import { REMOTE_STATUS, type TRemote, useRemote } from "@/hooks/use-remote";
import type { TApiError } from "@/lib/api/errors";
import type { TSampleView } from "@/lib/api/types";
import type { TQueueItem } from "@/lib/queue/types";
import { SAMPLE_STATUS } from "@/shared/domain";

export type TSampleResult = {
	sampleId: string;
	remote: TRemote<TSampleView>;
	local: TQueueItem | null;
	view: TSampleView | null;
	photoUri: string | null;
	canDispatch: boolean;
	batch: string;
	setBatch: (value: string) => void;
	dispatching: boolean;
	dispatchError: TApiError | null;
	dispatch: () => void;
	reload: () => void;
};

const DEFAULT_BATCH = "LAB-2610-E";

export const useSampleResult = (sampleId: string): TSampleResult => {
	const api = useApi();
	const queue = useAppState((state) => state.queue);
	const samplerName = useAppState((state) => state.settings.samplerName);
	const local = A.find(A.reverse(queue), (item) => item.sampleId === sampleId) ?? null;
	const { state, reload } = useRemote(() => api.getSample(sampleId), `${sampleId}:${local?.status ?? ""}`);
	const [batch, setBatch] = useState(DEFAULT_BATCH);
	const [dispatching, setDispatching] = useState(false);
	const [dispatchError, setDispatchError] = useState<TApiError | null>(null);
	const view = state.status === REMOTE_STATUS.SUCCESS ? state.data : (local?.result ?? null);
	const photoUri = api.photoUrl(view?.photo_url ?? null) ?? local?.photo?.uri ?? null;

	const dispatch = async (): Promise<void> => {
		setDispatching(true);
		setDispatchError(null);
		const result = await api.dispatch(sampleId, batch.trim().toUpperCase(), samplerName || null);
		setDispatching(false);
		if (!result.ok) {
			setDispatchError(result.error);
			return;
		}
		reload();
	};

	return {
		sampleId,
		remote: state,
		local,
		view,
		photoUri,
		canDispatch: view?.status === SAMPLE_STATUS.SCREENED,
		batch,
		setBatch,
		dispatching,
		dispatchError,
		dispatch: (): void => {
			void dispatch();
		},
		reload,
	};
};
