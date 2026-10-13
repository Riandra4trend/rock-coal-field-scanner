import { localized } from "@/lib/i18n/locale";
import { SCAN_MESSAGE_ID } from "@/messages/capture/scan-message.id";

export const SCAN_MESSAGE_EN = {
	TITLE: "Scan sample label",
	SUBTITLE: "Hold the QR code or barcode on the bag inside the frame.",
	ALLOW_CAMERA: "Allow camera",
	PERMISSION: "The camera is needed to read the label.",
	FALLBACK: "No camera, or the label is damaged? Go back and type the sample ID.",
} as const;

export const SCAN_MESSAGE = localized(SCAN_MESSAGE_EN, SCAN_MESSAGE_ID);
