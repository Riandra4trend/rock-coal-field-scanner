import { A, D } from "@mobily/ts-belt";
import type { TQueueItem, TQueueStore } from "@/lib/queue/types";

export type TKeyValue = {
	read: (key: string) => string | null;
	write: (key: string, value: string) => void;
};

const parse = (raw: string | null): Record<string, TQueueItem> => {
	if (raw === null) {
		return {};
	}
	try {
		return JSON.parse(raw) as Record<string, TQueueItem>;
	} catch {
		return {};
	}
};

export const createKeyValueStore = (storage: TKeyValue, key: string): TQueueStore => {
	const load = (): Record<string, TQueueItem> => parse(storage.read(key));
	const save = (items: Record<string, TQueueItem>): void => storage.write(key, JSON.stringify(items));
	return {
		list: async (): Promise<TQueueItem[]> => [...A.sortBy(D.values(load()), (item) => item.capturedAt)],
		put: async (item: TQueueItem): Promise<void> => save(D.set(load(), item.localId, item)),
		remove: async (localId: string): Promise<void> => save(D.deleteKey(load(), localId)),
	};
};

export const memoryKeyValue = (): TKeyValue => {
	const values = new Map<string, string>();
	return {
		read: (key: string): string | null => values.get(key) ?? null,
		write: (key: string, value: string): void => {
			values.set(key, value);
		},
	};
};
