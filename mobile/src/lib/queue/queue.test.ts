import { describe, expect, it } from "vitest";
import { ERROR_CODE } from "@/lib/api/errors";
import {
	backoffMs,
	countByStatus,
	dueItems,
	ENQUEUE_FAILURE,
	enqueue,
	markFailed,
	markSynced,
	markSyncing,
	pendingCount,
	recoverInterrupted,
	requeue,
} from "@/lib/queue/queue";
import { apiError, draft, view } from "@/lib/queue/test-support";
import type { TQueueItem } from "@/lib/queue/types";
import { SYNC_STATUS } from "@/shared/domain";

const NOW = new Date("2026-10-13T03:00:00Z");

const queued = (sampleId: string, capturedAt: string, items: TQueueItem[] = []): TQueueItem[] => {
	const result = enqueue(items, draft(sampleId, capturedAt), {
		localId: `local-${sampleId}`,
		clientCaptureId: `capture-${sampleId}`,
	});
	if (!result.ok) {
		throw new Error(result.reason);
	}
	return result.items;
};

describe("enqueue", () => {
	it("adds a queued item with no attempts", () => {
		const [item] = queued("CP-26-0186", "2026-10-13T02:15:00Z");
		expect(item?.status).toBe(SYNC_STATUS.QUEUED);
		expect(item?.attempts).toBe(0);
		expect(item?.clientCaptureId).toBe("capture-CP-26-0186");
	});

	it("refuses a second unsent capture with the same sample ID", () => {
		const items = queued("CP-26-0186", "2026-10-13T02:15:00Z");
		const again = enqueue(items, draft("CP-26-0186", "2026-10-13T02:30:00Z"), {
			localId: "x",
			clientCaptureId: "y",
		});
		expect(again).toEqual({ ok: false, reason: ENQUEUE_FAILURE.DUPLICATE_ID });
	});

	it("allows the ID again once the earlier capture has synced", () => {
		const items = markSynced(
			queued("CP-26-0186", "2026-10-13T02:15:00Z"),
			"local-CP-26-0186",
			view("CP-26-0186"),
			NOW,
		);
		expect(
			enqueue(items, draft("CP-26-0186", "2026-10-13T04:00:00Z"), { localId: "x", clientCaptureId: "y" }).ok,
		).toBe(true);
	});
});

describe("failures and backoff", () => {
	it("waits and backs off on transient failures", () => {
		const items = markFailed(
			queued("CP-26-0186", "2026-10-13T02:15:00Z"),
			"local-CP-26-0186",
			apiError(ERROR_CODE.SERVER_UNREACHABLE, null),
			NOW,
		);
		expect(items[0]?.status).toBe(SYNC_STATUS.WAITING);
		expect(items[0]?.attempts).toBe(1);
		expect(items[0]?.nextAttemptAt).toBe("2026-10-13T03:00:30.000Z");
		expect(dueItems(items, NOW, false)).toHaveLength(0);
		expect(dueItems(items, new Date("2026-10-13T03:00:31Z"), false)).toHaveLength(1);
		expect(dueItems(items, NOW, true)).toHaveLength(1);
	});

	it("rejects without retrying when the server refuses the data", () => {
		const items = markFailed(
			queued("CP-26-0186", "2026-10-13T02:15:00Z"),
			"local-CP-26-0186",
			apiError(ERROR_CODE.SAMPLE_CONFLICT, 409),
			NOW,
		);
		expect(items[0]?.status).toBe(SYNC_STATUS.REJECTED);
		expect(dueItems(items, NOW, true)).toHaveLength(0);
		expect(requeue(items, "local-CP-26-0186")[0]?.status).toBe(SYNC_STATUS.QUEUED);
	});

	it("grows the backoff and caps it", () => {
		expect([1, 2, 3, 4, 5, 9].map(backoffMs)).toEqual([30_000, 60_000, 120_000, 300_000, 900_000, 900_000]);
	});
});

describe("ordering, counts and recovery", () => {
	it("syncs in capture order", () => {
		const items = queued("CP-26-0002", "2026-10-13T02:30:00Z", queued("CP-26-0001", "2026-10-13T02:15:00Z"));
		const reversed = [...items].reverse();
		expect(dueItems(reversed, NOW, false).map((item) => item.sampleId)).toEqual(["CP-26-0001", "CP-26-0002"]);
	});

	it("counts by status and forgets the photo payload once synced", () => {
		let items = queued("CP-26-0002", "2026-10-13T02:30:00Z", queued("CP-26-0001", "2026-10-13T02:15:00Z"));
		items = markSyncing(items, "local-CP-26-0001");
		items = markSynced(items, "local-CP-26-0001", view("CP-26-0001"), NOW);
		const counts = countByStatus(items);
		expect(counts).toEqual({ queued: 1, syncing: 0, waiting: 0, rejected: 0, synced: 1 });
		expect(pendingCount(counts)).toBe(1);
		expect(items[0]?.photo?.base64).toBeNull();
		expect(items[0]?.syncedAt).toBe(NOW.toISOString());
	});

	it("puts an item interrupted mid-sync back in the queue", () => {
		const items = recoverInterrupted(
			markSyncing(queued("CP-26-0001", "2026-10-13T02:15:00Z"), "local-CP-26-0001"),
		);
		expect(items[0]?.status).toBe(SYNC_STATUS.QUEUED);
	});
});
