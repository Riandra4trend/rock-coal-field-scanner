import { useSyncExternalStore } from "react";
import type { TApiClient } from "@/lib/api/client";
import { appStore, type TAppState } from "@/state/app-state";
import { apiFor } from "@/state/services";

export const useAppState = <T>(select: (state: TAppState) => T): T =>
	useSyncExternalStore(
		appStore.subscribe,
		(): T => select(appStore.get()),
		(): T => select(appStore.get()),
	);

export const useApi = (): TApiClient => apiFor(useAppState((state) => state.settings.apiUrl));
