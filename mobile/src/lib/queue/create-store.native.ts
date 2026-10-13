import { openDatabaseAsync } from "expo-sqlite";
import { createSqliteStore, migrate } from "@/lib/queue/sqlite-store";
import type { TQueueStore } from "@/lib/queue/types";
import { DEFAULTS } from "@/shared/config";

export const createQueueStore = async (): Promise<TQueueStore> => {
	const database = await openDatabaseAsync(DEFAULTS.DATABASE);
	await migrate(database);
	return createSqliteStore(database, (): Date => new Date());
};
