import { A } from "@mobily/ts-belt";
import type { TQueueItem, TQueueStore } from "@/lib/queue/types";

export type TSqlDatabase = {
	execAsync: (source: string) => Promise<void>;
	runAsync: (source: string, ...params: (string | number | null)[]) => Promise<unknown>;
	getAllAsync: <T>(source: string, ...params: (string | number | null)[]) => Promise<T[]>;
	getFirstAsync: <T>(source: string, ...params: (string | number | null)[]) => Promise<T | null>;
};

type TPayloadRow = { payload: string };
type TVersionRow = { user_version: number };

export const SCHEMA_VERSION = 1;

const MIGRATIONS: readonly string[] = [
	`CREATE TABLE IF NOT EXISTS queue_items (
		local_id TEXT PRIMARY KEY NOT NULL,
		sample_id TEXT NOT NULL,
		status TEXT NOT NULL,
		captured_at TEXT NOT NULL,
		payload TEXT NOT NULL,
		updated_at TEXT NOT NULL
	);
	CREATE INDEX IF NOT EXISTS queue_items_status ON queue_items (status, captured_at);`,
];

export const migrate = async (database: TSqlDatabase): Promise<number> => {
	const row = await database.getFirstAsync<TVersionRow>("PRAGMA user_version");
	const current = row?.user_version ?? 0;
	const pending = A.drop(MIGRATIONS, current);
	for (const script of pending) {
		await database.execAsync(script);
	}
	await database.execAsync(`PRAGMA user_version = ${MIGRATIONS.length}`);
	return MIGRATIONS.length;
};

export const createSqliteStore = (database: TSqlDatabase, now: () => Date): TQueueStore => ({
	list: async (): Promise<TQueueItem[]> => {
		const rows = await database.getAllAsync<TPayloadRow>(
			"SELECT payload FROM queue_items ORDER BY captured_at",
		);
		return [...A.map(rows, (row) => JSON.parse(row.payload) as TQueueItem)];
	},
	put: async (item: TQueueItem): Promise<void> => {
		await database.runAsync(
			"INSERT OR REPLACE INTO queue_items (local_id, sample_id, status, captured_at, payload, updated_at) " +
				"VALUES (?, ?, ?, ?, ?, ?)",
			item.localId,
			item.sampleId,
			item.status,
			item.capturedAt,
			JSON.stringify(item),
			now().toISOString(),
		);
	},
	remove: async (localId: string): Promise<void> => {
		await database.runAsync("DELETE FROM queue_items WHERE local_id = ?", localId);
	},
});
