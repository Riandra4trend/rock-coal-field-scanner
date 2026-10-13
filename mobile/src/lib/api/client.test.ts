import { describe, expect, it } from "vitest";
import { createApiClient, type TFetch } from "@/lib/api/client";
import { ERROR_CODE, isTransient } from "@/lib/api/errors";
import { createLogger } from "@/lib/logger";

type TCall = { url: string; init: RequestInit | undefined };

const silent = createLogger("test", "0.0.0", () => undefined);

const client = (respond: (call: TCall) => Promise<Response>, calls: TCall[] = []) =>
	createApiClient({
		baseUrl: "http://scanner.test/",
		fetch: ((url: string, init?: RequestInit) => {
			const call = { url, init };
			calls.push(call);
			return respond(call);
		}) as TFetch,
		logger: silent,
		newRequestId: () => "req-0000000001",
		timeoutMs: 50,
	});

const json = (status: number, body: unknown, headers: Record<string, string> = {}): Response =>
	new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

describe("api client", () => {
	it("sends the request ID and decodes a success", async () => {
		const calls: TCall[] = [];
		const result = await client(async () => json(200, { items: [], count: 0 }), calls).listSamples(
			"demo-coal-pit",
		);
		expect(result).toEqual({ ok: true, data: { items: [], count: 0 } });
		expect(calls[0]?.url).toBe("http://scanner.test/v1/samples?site_id=demo-coal-pit");
		expect(new Headers(calls[0]?.init?.headers).get("X-Request-ID")).toBe("req-0000000001");
	});

	it("maps the error envelope to a typed error with the server's request ID", async () => {
		const envelope = { error: { code: "sample_conflict", message: "x", details: null, request_id: "srv-1" } };
		const result = await client(async () => json(409, envelope, { "X-Request-ID": "srv-1" })).getSample(
			"CP-26-0001",
		);
		expect(result).toEqual({
			ok: false,
			error: { code: ERROR_CODE.SAMPLE_CONFLICT, status: 409, requestId: "srv-1", details: null },
		});
	});

	it("treats unknown codes and non-JSON bodies as unknown errors", async () => {
		const result = await client(async () => new Response("bad gateway", { status: 502 })).health();
		expect(result.ok ? null : result.error.code).toBe(ERROR_CODE.UNKNOWN);
	});

	it("reports an unreachable server and a timeout as transient", async () => {
		const down = await client(async () => {
			throw new TypeError("Failed to fetch");
		}).health();
		expect(down.ok ? null : down.error.code).toBe(ERROR_CODE.SERVER_UNREACHABLE);
		const slow = await client(
			(call) =>
				new Promise((_, reject) => {
					call.init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
				}),
		).health();
		expect(slow.ok ? null : slow.error.code).toBe(ERROR_CODE.TIMEOUT);
		expect(!slow.ok && isTransient(slow.error)).toBe(true);
	});

	it("builds absolute photo URLs from server paths", () => {
		const api = client(async () => json(200, {}));
		expect(api.photoUrl("/v1/samples/CP-26-0001/photo")).toBe(
			"http://scanner.test/v1/samples/CP-26-0001/photo",
		);
		expect(api.photoUrl(null)).toBeNull();
	});
});
