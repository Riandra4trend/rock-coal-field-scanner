import { localized } from "@/lib/i18n/locale";
import { SETTINGS_MESSAGE_ID } from "@/messages/settings/message.id";

export const SETTINGS_MESSAGE_EN = {
	TITLE: "Settings",
	SUBTITLE: "Where samples sync, and who is sampling.",
	SERVER: "Server address",
	SERVER_HINT: "The screening API this phone syncs to.",
	SITE: "Site",
	LANGUAGE: "Language",
	SAMPLER: "Your name",
	SAMPLER_PLACEHOLDER: "Name on the custody record",
	SAVE: "Save settings",
	SAVED: "Settings saved",
	ABOUT: "About this build",
	APP_VERSION: "App version",
	API_VERSION: "Server version",
	MODEL: "Rock model",
	SERVER_STATUS: "Server",
	SERVER_OK: "Reachable",
	SERVER_DOWN: "Not reachable",
	QUEUE: "On this phone",
	QUEUE_DETAIL: "{pending} not synced, {synced} synced",
	CLEAR_SYNCED: "Remove synced samples from this phone",
	CLEARED: "Synced samples removed from this phone",
} as const;

export const SETTINGS_MESSAGE = localized(SETTINGS_MESSAGE_EN, SETTINGS_MESSAGE_ID);

export const LOCALE_NAME = {
	en: "English",
	id: "Bahasa Indonesia",
} as const;
