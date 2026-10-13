import type { TQueueItem } from "@/lib/queue/types";
import { DEFAULT_SETTINGS, type TSettings } from "@/lib/settings";
import { createStore } from "@/state/store";

export type TAppState = {
	ready: boolean;
	queue: TQueueItem[];
	settings: TSettings;
	syncing: boolean;
	lastSyncAt: string | null;
	scannedId: string | null;
};

export const INITIAL_STATE: TAppState = {
	ready: false,
	queue: [],
	settings: DEFAULT_SETTINGS,
	syncing: false,
	lastSyncAt: null,
	scannedId: null,
};

export const appStore = createStore<TAppState>(INITIAL_STATE);
