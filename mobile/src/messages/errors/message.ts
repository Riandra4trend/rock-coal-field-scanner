import { localized } from "@/lib/i18n/locale";
import { ERROR_MESSAGE_ID, ERROR_TEXT_ID } from "@/messages/errors/message.id";

export const ERROR_MESSAGE_EN = {
	offline: "No connection. Saved samples sync later.",
	timeout: "The server took too long to answer.",
	server_unreachable: "The server cannot be reached.",
	validation_error: "Some values are missing or out of range.",
	not_found: "That record does not exist on the server.",
	sample_conflict: "This sample ID is already registered from another capture. Check the label.",
	invalid_transition: "This sample already has its lab result.",
	unreadable_photo: "The photo could not be read. Retake it.",
	payload_too_large: "The photo or file is too large.",
	internal_error: "The server hit an error.",
	unknown: "Something went wrong.",
} as const;

export const ERROR_TEXT_EN = {
	REFERENCE: "Reference {requestId}",
} as const;

export const ERROR_MESSAGE = localized(ERROR_MESSAGE_EN, ERROR_MESSAGE_ID);
export const ERROR_TEXT = localized(ERROR_TEXT_EN, ERROR_TEXT_ID);
