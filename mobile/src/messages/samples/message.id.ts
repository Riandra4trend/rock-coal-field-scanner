import type { TTranslation } from "@/lib/i18n/locale";
import type {
	SAMPLE_STATUS_LABEL_EN,
	SAMPLES_MESSAGE_EN,
	SYNC_STATUS_LABEL_EN,
} from "@/messages/samples/message";

export const SAMPLES_MESSAGE_ID: TTranslation<typeof SAMPLES_MESSAGE_EN> = {
	TITLE: "Sampel",
	SUBTITLE: "Diambil di ponsel ini dan disinkronkan dari situs.",
	SYNC_NOW: "Sinkronkan sekarang",
	SYNCING: "Menyinkronkan",
	PENDING: "{count} belum tersinkron",
	ALL_SYNCED: "Semua di ponsel ini sudah tersinkron",
	LAST_SYNC: "Percobaan terakhir {time}",
	FILTER_ALL: "Semua",
	FILTER_PENDING: "Belum sinkron",
	FILTER_FLAGGED: "Penanda mineral",
	FILTER_ASSAYED: "Hasil lab",
	EMPTY_TITLE: "Belum ada sampel di sini",
	EMPTY_BODY: "Sampel yang diambil muncul di sini, yang terbaru di atas.",
	SERVER_UNREACHABLE: "Server tidak dapat dihubungi. Menampilkan sampel yang tersimpan di ponsel ini.",
	SCREENING_PENDING: "Disaring setelah sinkron",
	ON_PHONE: "Di ponsel ini: {classes}",
	GAR: "GAR",
	BY: "oleh {name}",
	COUNT: "{shown} dari {total} sampel",
};

export const SYNC_STATUS_LABEL_ID: TTranslation<typeof SYNC_STATUS_LABEL_EN> = {
	queued: "Antre",
	syncing: "Menyinkronkan",
	synced: "Tersinkron",
	waiting: "Menunggu sinyal",
	rejected: "Perlu perhatian",
};

export const SAMPLE_STATUS_LABEL_ID: TTranslation<typeof SAMPLE_STATUS_LABEL_EN> = {
	screened: "Tersaring",
	dispatched: "Di lab",
	assayed: "Hasil lab masuk",
};
