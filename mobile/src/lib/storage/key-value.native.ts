import { Storage } from "expo-sqlite/kv-store";
import type { TKeyValue } from "@/lib/queue/memory-store";

export const deviceKeyValue = (): TKeyValue => ({
	read: (key: string): string | null => Storage.getItemSync(key),
	write: (key: string, value: string): void => Storage.setItemSync(key, value),
});
