import { useCallback, useEffect, useRef, useState } from "react";
import type { TApiError, TApiResult } from "@/lib/api/errors";

export const REMOTE_STATUS = {
	LOADING: "loading",
	SUCCESS: "success",
	FAILURE: "failure",
} as const;

export type TRemote<T> =
	| { status: typeof REMOTE_STATUS.LOADING; data: T | null }
	| { status: typeof REMOTE_STATUS.SUCCESS; data: T }
	| { status: typeof REMOTE_STATUS.FAILURE; error: TApiError; data: T | null };

export type TRemoteHandle<T> = { state: TRemote<T>; reload: () => void };

export const useRemote = <T>(load: () => Promise<TApiResult<T>>, key: string): TRemoteHandle<T> => {
	const [state, setState] = useState<TRemote<T>>({ status: REMOTE_STATUS.LOADING, data: null });
	const [generation, setGeneration] = useState(0);
	const latest = useRef(load);
	latest.current = load;

	useEffect(() => {
		let active = true;
		setState((previous) => ({ status: REMOTE_STATUS.LOADING, data: previous.data }));
		latest.current().then((result): void => {
			if (!active) {
				return;
			}
			setState((previous) =>
				result.ok
					? { status: REMOTE_STATUS.SUCCESS, data: result.data }
					: { status: REMOTE_STATUS.FAILURE, error: result.error, data: previous.data },
			);
		});
		return (): void => {
			active = false;
		};
	}, [key, generation]);

	const reload = useCallback((): void => setGeneration((value) => value + 1), []);
	return { state, reload };
};
