import type { TTranslation } from "@/lib/i18n/locale";
import type { SCAN_MESSAGE_EN } from "@/messages/capture/scan-message";

export const SCAN_MESSAGE_ID: TTranslation<typeof SCAN_MESSAGE_EN> = {
	TITLE: "Pindai label sampel",
	SUBTITLE: "Arahkan kode QR atau kode batang pada kantong ke dalam bingkai.",
	ALLOW_CAMERA: "Izinkan kamera",
	PERMISSION: "Kamera diperlukan untuk membaca label.",
	FALLBACK: "Tidak ada kamera, atau labelnya rusak? Kembali dan ketik kode sampel.",
};
