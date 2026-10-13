import initSqlJs, { type Database, type SqlValue } from "sql.js";
import { beforeEach, describe, expect, it } from "vitest";
import { enqueue, markSynced } from "@/lib/queue/queue";
import { createSqliteStore, migrate, SCHEMA_VERSION, type TSqlDatabase } from "@/lib/queue/sqlite-store";
import { draft, view } from "@/lib/queue/test-support";
import { SYNC_STATUS } from "@/shared/domain";

type TParam = string | number | null;

const adapter = (database: Database): TSqlDatabase => {
	const all = async <T>(source: string, ...params: TParam[]): Promise<T[]> => {
		const statement = database.prepare(source);
		statement.bind(params as SqlValue[]);
		const rows: T[] = [];
		while (statement.step()) {
			rows.push(statement.getAsObject() as T);
		}
		statement.free();
		return rows;
	};
	return {
		execAsync: async (source: string): Promise<void> => {
			database.exec(source);
		},
		runAsync: async (source: string, ...params: TParam[]): Promise<unknown> =>
			database.run(source, params as SqlValue[]),
		getAllAsync: all,
		getFirstAsync: async <T>(source: string, ...params: TParam[]): Promise<T | null> =>
			(await all<T>(source, ...params))[0] ?? null,
	};
};

describe("SQLite queue store (the SQL the phone runs, executed by sql.js)", () => {
	let database: TSqlDatabase;

	beforeEach(async () => {
		const SQL = await initSqlJs();
		database = adapter(new SQL.Database());
	});

	it("migrates once and records the schema version", async () => {
		expect(await migrate(database)).toBe(SCHEMA_VERSION);
		expect(await migrate(database)).toBe(SCHEMA_VERSION);
		expect(await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version")).toEqual({
			user_version: 1,
		});
	});

	it("stores, updates, lists in capture order and removes items", async () => {
		await migrate(database);
		const store = createSqliteStore(database, () => new Date("2026-10-13T03:00:00Z"));
		const later = enqueue([], draft("CP-26-0002", "2026-10-13T02:30:00Z"), {
			localId: "b",
			clientCaptureId: "cb",
		});
		const earlier = enqueue([], draft("CP-26-0001", "2026-10-13T02:15:00Z"), {
			localId: "a",
			clientCaptureId: "ca",
		});
		if (!later.ok || !earlier.ok) {
			throw new Error("enqueue failed");
		}
		await store.put(later.item);
		await store.put(earlier.item);
		expect((await store.list()).map((item) => item.sampleId)).toEqual(["CP-26-0001", "CP-26-0002"]);
		const synced = markSynced([earlier.item], "a", view("CP-26-0001"), new Date("2026-10-13T03:00:00Z"));
		const [first] = synced;
		if (first) {
			await store.put(first);
		}
		const listed = await store.list();
		expect(listed).toHaveLength(2);
		expect(listed[0]?.status).toBe(SYNC_STATUS.SYNCED);
		expect(listed[0]?.result?.sample_id).toBe("CP-26-0001");
		await store.remove("a");
		expect((await store.list()).map((item) => item.localId)).toEqual(["b"]);
	});
});
