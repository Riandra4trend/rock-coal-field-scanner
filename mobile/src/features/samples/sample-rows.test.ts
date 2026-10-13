import { describe, expect, it } from "vitest";
import { filterRows, mergeRows } from "@/features/samples/sample-rows";
import type { TSampleSummary } from "@/lib/api/types";
import { enqueue, markSynced } from "@/lib/queue/queue";
import { draft, view } from "@/lib/queue/test-support";
import type { TQueueItem } from "@/lib/queue/types";
import { SAMPLE_FILTER, SAMPLE_STATUS, SYNC_STATUS } from "@/shared/domain";

const summary = (
	sampleId: string,
	capturedAt: string,
	extra: Partial<TSampleSummary> = {},
): TSampleSummary => ({
	sample_id: sampleId,
	site_id: "demo-coal-pit",
	pit_block: "PB-04",
	captured_at: capturedAt,
	captured_by: "Agus Prasetyo",
	status: SAMPLE_STATUS.SCREENED,
	top_class: "coal_medium_rank",
	prediction_set: ["coal_medium_rank"],
	gar_kcal_per_kg: null,
	raised_flags: [],
	photo_url: `/v1/samples/${sampleId}/photo`,
	...extra,
});

const local = (sampleId: string, capturedAt: string): TQueueItem[] => {
	const result = enqueue([], draft(sampleId, capturedAt), {
		localId: sampleId,
		clientCaptureId: `c-${sampleId}`,
	});
	return result.ok ? result.items : [];
};

const photoUrl = (path: string | null): string | null => (path ? `http://api${path}` : null);

describe("sample rows", () => {
	it("puts unsynced captures first, then everything else newest first", () => {
		const queue = [
			...local("CP-26-0300", "2026-10-12T01:00:00Z"),
			...local("CP-26-0301", "2026-10-13T01:00:00Z"),
		];
		const server = [
			summary("CP-26-0100", "2026-10-11T01:00:00Z"),
			summary("CP-26-0200", "2026-10-13T05:00:00Z"),
		];
		const rows = mergeRows(queue, server, photoUrl);
		expect(rows.map((row) => row.sampleId)).toEqual(["CP-26-0301", "CP-26-0300", "CP-26-0200", "CP-26-0100"]);
		expect(rows[0]?.syncStatus).toBe(SYNC_STATUS.QUEUED);
		expect(rows[2]?.photoUri).toBe("http://api/v1/samples/CP-26-0200/photo");
	});

	it("shows a synced capture once, using the server's row", () => {
		const synced = markSynced(
			local("CP-26-0200", "2026-10-13T05:00:00Z"),
			"CP-26-0200",
			view("CP-26-0200"),
			new Date(),
		);
		const rows = mergeRows(synced, [summary("CP-26-0200", "2026-10-13T05:00:00Z")], photoUrl);
		expect(rows).toHaveLength(1);
		expect(rows[0]?.key).toBe("server:CP-26-0200");
	});

	it("keeps a synced capture from this phone when the server list does not have it yet", () => {
		const synced = markSynced(
			local("CP-26-0201", "2026-10-13T05:00:00Z"),
			"CP-26-0201",
			view("CP-26-0201"),
			new Date(),
		);
		expect(mergeRows(synced, [], photoUrl).map((row) => row.key)).toEqual(["local:CP-26-0201"]);
	});

	it("filters by sync state, mineral flags and lab results", () => {
		const server = [
			summary("PS-26-0101", "2026-10-10T01:00:00Z", { raised_flags: ["Au", "As"] }),
			summary("CP-26-0150", "2026-10-09T01:00:00Z", { status: SAMPLE_STATUS.ASSAYED }),
		];
		const rows = mergeRows(local("CP-26-0302", "2026-10-13T01:00:00Z"), server, photoUrl);
		expect(filterRows(rows, SAMPLE_FILTER.PENDING).map((row) => row.sampleId)).toEqual(["CP-26-0302"]);
		expect(filterRows(rows, SAMPLE_FILTER.FLAGGED).map((row) => row.sampleId)).toEqual(["PS-26-0101"]);
		expect(filterRows(rows, SAMPLE_FILTER.ASSAYED).map((row) => row.sampleId)).toEqual(["CP-26-0150"]);
		expect(filterRows(rows, SAMPLE_FILTER.ALL)).toHaveLength(3);
	});
});
