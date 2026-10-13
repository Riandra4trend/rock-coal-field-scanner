import { describe, expect, it } from "vitest";
import { ERROR_CODE, type TApiResult } from "@/lib/api/errors";
import type { TSampleSubmission, TSampleView } from "@/lib/api/types";
import { createLogger } from "@/lib/logger";
import { createKeyValueStore, memoryKeyValue } from "@/lib/queue/memory-store";
import { enqueue } from "@/lib/queue/queue";
import { syncQueue, toSubmission } from "@/lib/queue/sync";
import { apiError, draft, view } from "@/lib/queue/test-support";
import type { TQueueItem } from "@/lib/queue/types";
import { SYNC_STATUS } from "@/shared/domain";

const silent = createLogger("test", "0.0.0", () => undefined);

const build = (): TQueueItem[] => {
	let items: TQueueItem[] = [];
	for (const [index, sampleId] of ["CP-26-0001", "CP-26-0002", "CP-26-0003"].entries()) {
		const result = enqueue(items, draft(sampleId, `2026-10-13T02:1${index}:00Z`), {
			localId: `local-${index}`,
			clientCaptureId: `capture-${index}`,
		});
		items = result.ok ? result.items : items;
	}
	return items;
};

const fakeApi = (answers: TApiResult<TSampleView>[], seen: TSampleSubmission[]) => ({
	submitSample: async (submission: TSampleSubmission): Promise<TApiResult<TSampleView>> => {
		seen.push(submission);
		return answers.shift() ?? { ok: true, data: view(submission.sample_id) };
	},
});

describe("syncQueue", () => {
	it("sends every due item in order and persists each result", async () => {
		const store = createKeyValueStore(memoryKeyValue(), "queue");
		const seen: TSampleSubmission[] = [];
		const changes: TQueueItem[][] = [];
		const outcome = await syncQueue(
			build(),
			{
				store,
				api: fakeApi([], seen),
				readPhoto: async () => "BASE64",
				now: () => new Date("2026-10-13T03:00:00Z"),
				logger: silent,
				onChange: (items) => changes.push(items),
			},
			false,
		);
		expect(seen.map((submission) => submission.sample_id)).toEqual([
			"CP-26-0001",
			"CP-26-0002",
			"CP-26-0003",
		]);
		expect(seen[0]?.photo).toEqual({ media_type: "image/jpeg", data_base64: "BASE64" });
		expect(outcome.report).toEqual({ attempted: 3, synced: 3, waiting: 0, rejected: 0 });
		expect((await store.list()).every((item) => item.status === SYNC_STATUS.SYNCED)).toBe(true);
		expect(changes[0]?.[0]?.status).toBe(SYNC_STATUS.SYNCING);
	});

	it("stops at the first network failure and keeps the rest queued", async () => {
		const seen: TSampleSubmission[] = [];
		const answers: TApiResult<TSampleView>[] = [
			{ ok: true, data: view("CP-26-0001") },
			{ ok: false, error: apiError(ERROR_CODE.SERVER_UNREACHABLE, null) },
		];
		const outcome = await syncQueue(
			build(),
			{
				store: createKeyValueStore(memoryKeyValue(), "queue"),
				api: fakeApi(answers, seen),
				readPhoto: async () => "BASE64",
				now: () => new Date("2026-10-13T03:00:00Z"),
				logger: silent,
				onChange: () => undefined,
			},
			false,
		);
		expect(seen).toHaveLength(2);
		expect(outcome.items.map((item) => item.status)).toEqual([
			SYNC_STATUS.SYNCED,
			SYNC_STATUS.WAITING,
			SYNC_STATUS.QUEUED,
		]);
		expect(outcome.report).toEqual({ attempted: 2, synced: 1, waiting: 1, rejected: 0 });
	});

	it("marks a refused sample for attention and carries on", async () => {
		const answers: TApiResult<TSampleView>[] = [
			{ ok: false, error: apiError(ERROR_CODE.SAMPLE_CONFLICT, 409) },
		];
		const outcome = await syncQueue(
			build(),
			{
				store: createKeyValueStore(memoryKeyValue(), "queue"),
				api: fakeApi(answers, []),
				readPhoto: async () => "BASE64",
				now: () => new Date("2026-10-13T03:00:00Z"),
				logger: silent,
				onChange: () => undefined,
			},
			false,
		);
		expect(outcome.items.map((item) => item.status)).toEqual([
			SYNC_STATUS.REJECTED,
			SYNC_STATUS.SYNCED,
			SYNC_STATUS.SYNCED,
		]);
		expect(outcome.items[0]?.lastError?.code).toBe(ERROR_CODE.SAMPLE_CONFLICT);
	});

	it("builds the wire payload with the client capture ID for idempotent retries", () => {
		const [item] = build();
		const submission = item ? toSubmission(item, null) : null;
		expect(submission?.client_capture_id).toBe("capture-0");
		expect(submission?.photo).toBeNull();
		expect(submission?.field_proximate?.total_moisture).toBe(31.6);
	});
});
