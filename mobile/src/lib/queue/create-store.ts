import { createKeyValueStore } from "@/lib/queue/memory-store";
import type { TQueueStore } from "@/lib/queue/types";
import { deviceKeyValue } from "@/lib/storage/key-value";
import { STORAGE_KEY } from "@/shared/config";

export const createQueueStore = async (): Promise<TQueueStore> =>
	createKeyValueStore(deviceKeyValue(), STORAGE_KEY.QUEUE);
