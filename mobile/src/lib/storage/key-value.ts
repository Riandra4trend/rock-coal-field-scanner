import { memoryKeyValue, type TKeyValue } from "@/lib/queue/memory-store";
import { STORAGE_KEY } from "@/shared/config";

const browserKeyValue = (): TKeyValue | null => {
	try {
		const storage = globalThis.localStorage;
		storage.getItem(STORAGE_KEY.SETTINGS);
		return {
			read: (key: string): string | null => storage.getItem(key),
			write: (key: string, value: string): void => storage.setItem(key, value),
		};
	} catch {
		return null;
	}
};

export const deviceKeyValue = (): TKeyValue => browserKeyValue() ?? memoryKeyValue();
