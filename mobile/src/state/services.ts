import Constants from "expo-constants";
import { randomUUID } from "expo-crypto";
import { createApiClient, type TApiClient } from "@/lib/api/client";
import { createLogger } from "@/lib/logger";
import type { TKeyValue } from "@/lib/queue/memory-store";
import { deviceKeyValue } from "@/lib/storage/key-value";
import { DEFAULTS } from "@/shared/config";

const UNKNOWN_VERSION = "dev";

export const APP_VERSION = Constants.expoConfig?.version ?? UNKNOWN_VERSION;

export const logger = createLogger(DEFAULTS.SERVICE, APP_VERSION);

export const newId = (): string => randomUUID();

const clients = new Map<string, TApiClient>();

export const apiFor = (baseUrl: string): TApiClient => {
	const existing = clients.get(baseUrl);
	if (existing) {
		return existing;
	}
	const client = createApiClient({
		baseUrl,
		fetch: (input: string, init?: RequestInit): Promise<Response> => fetch(input, init),
		logger,
		newRequestId: newId,
	});
	clients.set(baseUrl, client);
	return client;
};

let keyValue: TKeyValue | null = null;

export const settingsStorage = (): TKeyValue => {
	keyValue = keyValue ?? deviceKeyValue();
	return keyValue;
};
