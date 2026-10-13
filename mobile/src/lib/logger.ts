import { A, D } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";

export const LOG_LEVEL = { DEBUG: "debug", INFO: "info", WARN: "warn", ERROR: "error" } as const;
export type TLogLevel = (typeof LOG_LEVEL)[keyof typeof LOG_LEVEL];

export type TLogFields = Record<string, unknown>;
export type TLogSink = (line: string, level: TLogLevel) => void;

export type TLogger = {
	debug: (event: string, fields?: TLogFields) => void;
	info: (event: string, fields?: TLogFields) => void;
	warn: (event: string, fields?: TLogFields) => void;
	error: (event: string, fields?: TLogFields) => void;
};

const MASK = "***";
const SENSITIVE = [
	"password",
	"token",
	"secret",
	"authorization",
	"captured_by",
	"actor",
	"latitude",
	"longitude",
	"data_base64",
	"photo",
	"base64",
];
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;

export const redact = (key: string, value: unknown): unknown =>
	match(value)
		.when(
			() => A.includes(SENSITIVE, key.toLowerCase()),
			() => MASK,
		)
		.with(P.string, (text) => text.replace(EMAIL, MASK))
		.with(P.array(), (items) => A.map(items, (item) => redact("", item)))
		.with(P.nonNullable, (inner) =>
			typeof inner === "object"
				? D.mapWithKey(inner as TLogFields, (name, field) => redact(name, field))
				: inner,
		)
		.otherwise((other) => other);

const consoleSink: TLogSink = (line, level) =>
	match(level)
		.with(LOG_LEVEL.ERROR, () => console.error(line))
		.with(LOG_LEVEL.WARN, () => console.warn(line))
		.otherwise(() => console.log(line));

export const createLogger = (service: string, version: string, sink: TLogSink = consoleSink): TLogger => {
	const write =
		(level: TLogLevel) =>
		(event: string, fields: TLogFields = {}): void => {
			const safe = D.mapWithKey(fields, (key, value) => redact(key, value));
			sink(JSON.stringify({ ts: new Date().toISOString(), level, service, version, event, ...safe }), level);
		};
	return {
		debug: write(LOG_LEVEL.DEBUG),
		info: write(LOG_LEVEL.INFO),
		warn: write(LOG_LEVEL.WARN),
		error: write(LOG_LEVEL.ERROR),
	};
};
