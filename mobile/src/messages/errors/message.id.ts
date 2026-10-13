import type { TTranslation } from "@/lib/i18n/locale";
import type { ERROR_MESSAGE_EN, ERROR_TEXT_EN } from "@/messages/errors/message";

export const ERROR_MESSAGE_ID: TTranslation<typeof ERROR_MESSAGE_EN> = {
	offline: "Tidak ada koneksi. Sampel yang tersimpan akan disinkronkan nanti.",
	timeout: "Server terlalu lama menjawab.",
	server_unreachable: "Server tidak dapat dihubungi.",
	validation_error: "Ada nilai yang kosong atau di luar rentang.",
	not_found: "Data itu tidak ada di server.",
	sample_conflict: "Kode sampel ini sudah terdaftar dari pengambilan lain. Periksa labelnya.",
	invalid_transition: "Sampel ini sudah punya hasil lab.",
	unreadable_photo: "Foto tidak dapat dibaca. Ambil ulang.",
	payload_too_large: "Foto atau berkas terlalu besar.",
	internal_error: "Server mengalami galat.",
	unknown: "Terjadi kesalahan.",
};

export const ERROR_TEXT_ID: TTranslation<typeof ERROR_TEXT_EN> = {
	REFERENCE: "Referensi {requestId}",
};
