import type { TTranslation } from "@/lib/i18n/locale";
import type { CUSTODY_LABEL_EN, FLAG_LEVEL_LABEL_EN, RESULT_MESSAGE_EN } from "@/messages/result/message";

export const RESULT_MESSAGE_ID: TTranslation<typeof RESULT_MESSAGE_EN> = {
	TITLE: "Hasil penyaringan",
	SUBTITLE:
		"Apa yang ditunjukkan foto, nilai lapangan, dan pembacaan pXRF, beserta ketidakpastiannya. Lab yang memutuskan.",
	CAPTURED: "Diambil {time}",
	SAMPLER: "Pengambil sampel",
	BLOCK: "Blok",
	POSITION: "Posisi",
	ACCURACY: "akurasi {metres} m",
	ROCK_TITLE: "Jenis batuan",
	PREDICTION_SET: "Himpunan prediksi pada target cakupan {coverage}",
	SET_EXPLAINER:
		"Untuk foto yang diambil seperti foto kalibrasi, kelas yang benar ada di himpunan ini sekitar {coverage} dari waktu. Lebih dari satu kelas berarti foto saja tidak cukup untuk memutuskan.",
	SCORES: "Skor model",
	UNFAMILIAR: "Foto ini tidak mirip foto pelatihan. Anggap kelas-kelas ini tidak andal.",
	NO_CLASS_PASSED:
		"Tidak ada kelas yang lolos ambangnya: foto ini tidak mirip foto kalibrasi, jadi hanya kelas yang paling mungkin yang ditampilkan.",
	ON_PHONE_TITLE: "Disaring di ponsel ini sebelum sinkron",
	MODEL_NOTE: "Model {version}, dilatih dengan tekstur sintetis. Akurasi di lapangan belum diketahui.",
	COAL_TITLE: "Estimasi nilai kalor",
	GAR: "GAR, kotor sebagaimana diterima",
	GAD: "GAD, kotor kering udara",
	NAR: "NAR, bersih sebagaimana diterima",
	DRY: "Kotor, basis kering",
	DAF: "Kotor, kering bebas abu",
	MJ: "GAR dalam MJ/kg",
	INTERVAL_LEVEL: "Interval prediksi {level}",
	CALIBRATION: "Kalibrasi situs v{version}, {pairs} pasangan lapangan dan lab",
	NO_CALIBRATION: "Belum ada estimasi nilai kalor",
	RANK_TITLE: "Peringkat ASTM D388",
	RANK_AT_ESTIMATE: "Pada nilai estimasi",
	RANK_CANDIDATES: "Mungkin di sepanjang interval",
	FIXED_CARBON_DMMF: "Karbon tertambat, dmmf",
	BTU_MMMF: "Nilai kotor lembap mmf",
	BED_MOISTURE: "Kadar air lapisan yang dipakai",
	MINERAL_TITLE: "Penanda mineral dari pXRF",
	SHOTS: "{above} dari {total} tembakan di atas {threshold}",
	SHOTS_DETECTED: "terdeteksi di {above} dari {total} tembakan",
	MAX: "Tertinggi {value}",
	LOD: "Batas deteksi {value}",
	CUSTODY_TITLE: "Rantai pengawasan",
	LAB_TITLE: "Perbandingan laboratorium",
	LAB_GAR: "GAR lab",
	RESIDUAL: "Estimasi dikurangi lab",
	INSIDE: "Nilai lab di dalam interval",
	OUTSIDE: "Nilai lab di luar interval",
	LITHOLOGY: "Litologi tercatat",
	IN_SET: "Ada di himpunan prediksi",
	NOT_IN_SET: "Tidak ada di himpunan prediksi",
	PXRF: "pXRF",
	SEND_TO_LAB: "Kirim ke lab",
	SENDING: "Mengirim",
	BATCH_LABEL: "Batch lab",
	BATCH_PLACEHOLDER: "LAB-2610-E",
	PENDING_TITLE: "Menunggu sinkron",
	PENDING_BODY:
		"Penyaringan berjalan di server saat sampel ini tersinkron. Sampel aman di ponsel ini sampai saat itu.",
	REJECTED_TITLE: "Server menolak sampel ini",
	NOT_FOUND: "Sampel ini tidak ada di server maupun di ponsel ini.",
	FIELD_VALUES: "Nilai lapangan",
	FIELD_SUMMARY_AR: "Sebagaimana diterima: kadar air {moisture}%, abu {ash}%, zat terbang {volatile}%",
	FIELD_SUMMARY_AD:
		"Kering udara: kadar air {moisture}%, abu {ash}%, zat terbang {volatile}%; kadar air total {total}%",
};

export const CUSTODY_LABEL_ID: TTranslation<typeof CUSTODY_LABEL_EN> = {
	captured: "Diambil",
	synced: "Tersinkron ke server",
	dispatched: "Dikirim ke lab",
	assay_reported: "Hasil lab diterima",
};

export const FLAG_LEVEL_LABEL_ID: TTranslation<typeof FLAG_LEVEL_LABEL_EN> = {
	not_detected: "Tidak terdeteksi",
	inconclusive: "Belum pasti",
	background: "Latar",
	borderline: "Di ambang",
	indicative: "Indikatif",
	strong: "Kuat",
};
