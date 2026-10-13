import { localized } from "@/lib/i18n/locale";
import {
	SAMPLE_STATUS_LABEL_ID,
	SAMPLES_MESSAGE_ID,
	SYNC_STATUS_LABEL_ID,
} from "@/messages/samples/message.id";

export const SAMPLES_MESSAGE_EN = {
	TITLE: "Samples",
	SUBTITLE: "Captured on this phone and synced from the site.",
	SYNC_NOW: "Sync now",
	SYNCING: "Syncing",
	PENDING: "{count} not synced yet",
	ALL_SYNCED: "Everything on this phone is synced",
	LAST_SYNC: "Last attempt {time}",
	FILTER_ALL: "All",
	FILTER_PENDING: "Not synced",
	FILTER_FLAGGED: "Mineral flags",
	FILTER_ASSAYED: "Lab results",
	EMPTY_TITLE: "No samples here",
	EMPTY_BODY: "Captured samples appear here, newest first.",
	SERVER_UNREACHABLE: "The server cannot be reached. Showing samples saved on this phone.",
	SCREENING_PENDING: "Screening after sync",
	ON_PHONE: "On this phone: {classes}",
	GAR: "GAR",
	BY: "by {name}",
	COUNT: "{shown} of {total} samples",
} as const;

export const SYNC_STATUS_LABEL_EN = {
	queued: "Queued",
	syncing: "Syncing",
	synced: "Synced",
	waiting: "Waiting for signal",
	rejected: "Needs attention",
} as const;

export const SAMPLE_STATUS_LABEL_EN = {
	screened: "Screened",
	dispatched: "At the lab",
	assayed: "Lab result in",
} as const;

export const SAMPLES_MESSAGE = localized(SAMPLES_MESSAGE_EN, SAMPLES_MESSAGE_ID);
export const SYNC_STATUS_LABEL = localized(SYNC_STATUS_LABEL_EN, SYNC_STATUS_LABEL_ID);
export const SAMPLE_STATUS_LABEL = localized(SAMPLE_STATUS_LABEL_EN, SAMPLE_STATUS_LABEL_ID);
