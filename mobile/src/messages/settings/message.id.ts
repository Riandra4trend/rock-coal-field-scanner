import type { TTranslation } from "@/lib/i18n/locale";
import type { SETTINGS_MESSAGE_EN } from "@/messages/settings/message";

export const SETTINGS_MESSAGE_ID: TTranslation<typeof SETTINGS_MESSAGE_EN> = {
	TITLE: "Pengaturan",
	SUBTITLE: "Ke mana sampel disinkronkan, dan siapa yang mengambil sampel.",
	SERVER: "Alamat server",
	SERVER_HINT: "API penyaringan tujuan sinkron ponsel ini.",
	SITE: "Situs",
	LANGUAGE: "Bahasa",
	SAMPLER: "Nama Anda",
	SAMPLER_PLACEHOLDER: "Nama pada catatan pengawasan",
	SAVE: "Simpan pengaturan",
	SAVED: "Pengaturan tersimpan",
	ABOUT: "Tentang versi ini",
	APP_VERSION: "Versi aplikasi",
	API_VERSION: "Versi server",
	MODEL: "Model batuan",
	SERVER_STATUS: "Server",
	SERVER_OK: "Terhubung",
	SERVER_DOWN: "Tidak terhubung",
	QUEUE: "Di ponsel ini",
	QUEUE_DETAIL: "{pending} belum tersinkron, {synced} tersinkron",
	CLEAR_SYNCED: "Hapus sampel tersinkron dari ponsel ini",
	CLEARED: "Sampel tersinkron sudah dihapus dari ponsel ini",
};
