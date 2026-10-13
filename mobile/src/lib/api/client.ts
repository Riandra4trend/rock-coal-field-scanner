import { match, P } from "ts-pattern";
import { ERROR_CODE, networkError, type TApiError, type TApiResult, toErrorCode } from "@/lib/api/errors";
import type { THealth, TLabImport, TReconciliation, TSite } from "@/lib/api/lab-types";
import type { TSampleList, TSampleSubmission, TSampleView } from "@/lib/api/types";
import type { TLogger } from "@/lib/logger";
import { API_PATH, DEFAULTS } from "@/shared/config";

export type TFetch = (input: string, init?: RequestInit) => Promise<Response>;

export type TApiClient = {
	health: () => Promise<TApiResult<THealth>>;
	listSamples: (siteId: string | null) => Promise<TApiResult<TSampleList>>;
	getSample: (sampleId: string) => Promise<TApiResult<TSampleView>>;
	submitSample: (submission: TSampleSubmission) => Promise<TApiResult<TSampleView>>;
	dispatch: (sampleId: string, labBatch: string, actor: string | null) => Promise<TApiResult<TSampleView>>;
	importLab: (csv: string) => Promise<TApiResult<TLabImport>>;
	reconciliation: (siteId: string) => Promise<TApiResult<TReconciliation>>;
	sites: () => Promise<TApiResult<TSite[]>>;
	photoUrl: (path: string | null) => string | null;
};

export type TClientOptions = {
	baseUrl: string;
	fetch: TFetch;
	logger: TLogger;
	newRequestId: () => string;
	timeoutMs?: number;
};

const METHOD = { GET: "GET", POST: "POST" } as const;
type TMethod = (typeof METHOD)[keyof typeof METHOD];

const failureFrom = async (response: Response, requestId: string): Promise<TApiError> => {
	const body: unknown = await response.json().catch((): null => null);
	const error = match(body)
		.with({ error: { code: P.string } }, (value) => value.error)
		.otherwise(() => null);
	return {
		code: error ? toErrorCode(error.code) : ERROR_CODE.UNKNOWN,
		status: response.status,
		requestId: response.headers.get("X-Request-ID") ?? requestId,
		details: error && "details" in error ? error.details : null,
	};
};

export const createApiClient = (options: TClientOptions): TApiClient => {
	const base = options.baseUrl.replace(/\/+$/, "");
	const timeoutMs = options.timeoutMs ?? DEFAULTS.REQUEST_TIMEOUT_MS;

	const request = async <T>(method: TMethod, path: string, body?: unknown): Promise<TApiResult<T>> => {
		const requestId = options.newRequestId();
		const controller = new AbortController();
		const timer = setTimeout((): void => controller.abort(), timeoutMs);
		try {
			const response = await options.fetch(`${base}${path}`, {
				method,
				headers: { "Content-Type": "application/json", "X-Request-ID": requestId },
				body: body === undefined ? undefined : JSON.stringify(body),
				signal: controller.signal,
			});
			if (!response.ok) {
				const error = await failureFrom(response, requestId);
				options.logger.warn("api.request_failed", {
					path,
					status: error.status,
					code: error.code,
					requestId,
				});
				return { ok: false, error };
			}
			return { ok: true, data: (await response.json()) as T };
		} catch (cause) {
			const code = controller.signal.aborted ? ERROR_CODE.TIMEOUT : ERROR_CODE.SERVER_UNREACHABLE;
			options.logger.warn("api.unreachable", { path, code, requestId, cause: String(cause) });
			return { ok: false, error: networkError(code, requestId) };
		} finally {
			clearTimeout(timer);
		}
	};

	return {
		health: () => request<THealth>(METHOD.GET, API_PATH.HEALTH),
		listSamples: (siteId) =>
			request<TSampleList>(
				METHOD.GET,
				siteId ? `${API_PATH.SAMPLES}?site_id=${encodeURIComponent(siteId)}` : API_PATH.SAMPLES,
			),
		getSample: (sampleId) =>
			request<TSampleView>(METHOD.GET, `${API_PATH.SAMPLES}/${encodeURIComponent(sampleId)}`),
		submitSample: (submission) => request<TSampleView>(METHOD.POST, API_PATH.SAMPLES, submission),
		dispatch: (sampleId, labBatch, actor) =>
			request<TSampleView>(METHOD.POST, `${API_PATH.SAMPLES}/${encodeURIComponent(sampleId)}/dispatch`, {
				lab_batch: labBatch,
				actor,
			}),
		importLab: (csv) => request<TLabImport>(METHOD.POST, API_PATH.LAB_RESULTS, { csv }),
		reconciliation: (siteId) =>
			request<TReconciliation>(
				METHOD.GET,
				`${API_PATH.RECONCILIATION}?site_id=${encodeURIComponent(siteId)}`,
			),
		sites: () => request<TSite[]>(METHOD.GET, API_PATH.SITES),
		photoUrl: (path) => (path ? `${base}${path}` : null),
	};
};
