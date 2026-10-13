import { A, D } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";

export const ERROR_CODE = {
	OFFLINE: "offline",
	TIMEOUT: "timeout",
	SERVER_UNREACHABLE: "server_unreachable",
	VALIDATION: "validation_error",
	NOT_FOUND: "not_found",
	SAMPLE_CONFLICT: "sample_conflict",
	INVALID_TRANSITION: "invalid_transition",
	UNREADABLE_PHOTO: "unreadable_photo",
	PAYLOAD_TOO_LARGE: "payload_too_large",
	INTERNAL: "internal_error",
	UNKNOWN: "unknown",
} as const;
export type TErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

export type TApiError = {
	code: TErrorCode;
	status: number | null;
	requestId: string | null;
	details: unknown;
};

export type TApiResult<T> = { ok: true; data: T } | { ok: false; error: TApiError };

const KNOWN_CODES: readonly string[] = D.values(ERROR_CODE);

export const toErrorCode = (value: unknown): TErrorCode =>
	match(value)
		.with(P.string, (code) => (A.includes(KNOWN_CODES, code) ? (code as TErrorCode) : ERROR_CODE.UNKNOWN))
		.otherwise(() => ERROR_CODE.UNKNOWN);

export const isTransient = (error: TApiError): boolean =>
	match(error.code)
		.with(
			ERROR_CODE.OFFLINE,
			ERROR_CODE.TIMEOUT,
			ERROR_CODE.SERVER_UNREACHABLE,
			ERROR_CODE.INTERNAL,
			() => true,
		)
		.otherwise(() => false);

export const networkError = (code: TErrorCode, requestId: string | null): TApiError => ({
	code,
	status: null,
	requestId,
	details: null,
});
