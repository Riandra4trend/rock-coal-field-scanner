import type { TTranslation } from "@/lib/i18n/locale";
import type { DRIFT_LABEL_EN, LAB_MESSAGE_EN } from "@/messages/lab/message";

export const LAB_MESSAGE_ID: TTranslation<typeof LAB_MESSAGE_EN> = {
	TITLE: "Rekonsiliasi lab",
	SUBTITLE: "Estimasi lapangan dibandingkan hasil laboratorium, dicocokkan dengan kode sampel.",
	IMPORT: "Impor hasil lab",
	IMPORTING: "Mengimpor",
	IMPORT_DONE: "{imported} hasil baru dan {updated} diperbarui. Kalibrasi kini v{version}.",
	IMPORT_DONE_NO_REFIT: "{imported} hasil baru dan {updated} diperbarui.",
	IMPORT_ISSUES: "{count} baris dilewati. Pertama: baris {row}, {column}: {message}",
	PAIRS: "Pasangan lapangan dan lab",
	COVERAGE: "Di dalam interval",
	TARGET: "target {level}",
	RMSE: "RMSE, estimasi dikurangi lab",
	MEAN_RESIDUAL: "Rerata residu",
	DRIFT_TITLE: "Pemeriksaan pergeseran kalibrasi",
	DRIFT_WINDOW: "{count} hasil lab terakhir",
	CHART_TITLE: "Estimasi dikurangi GAR lab, menurut urutan laporan",
	CHART_INSIDE: "Nilai lab di dalam interval",
	CHART_OUTSIDE: "Di luar interval",
	CHART_INTERVAL: "Setengah lebar interval",
	CALIBRATIONS_TITLE: "Versi kalibrasi",
	CALIBRATION_ROW: "{pairs} pasangan, RMSE {rmse} kcal/kg",
	HOLDOUT: "Blok pit yang ditahan: {coverage} di dalam, RMSE {rmse}",
	CURRENT: "Aktif",
	FIELD_BIAS_TITLE: "Alat lapangan dibandingkan lab",
	MOISTURE_BIAS: "Kadar air total",
	ASH_BIAS: "Abu, basis kering",
	BIAS_VALUE: "{value} poin, lapangan dikurangi lab",
	VERSION: "v{version}",
	ESTIMATE_VS_LAB: "{estimate} vs lab {lab}",
	ROCK_TITLE: "Himpunan prediksi dibandingkan litologi tercatat",
	ROCK_BODY: "{inSet} dari {samples} sampel tercatat memiliki litologinya di dalam himpunan prediksi.",
	RESIDUALS_TITLE: "Pasangan terbaru",
	EMPTY_TITLE: "Belum ada hasil lab",
	EMPTY_BODY:
		"Impor CSV laboratorium untuk membandingkan estimasi nilai kalor dengan hasil uji. Hasil uji mineral tampil di tiap sampel.",
};

export const DRIFT_LABEL_ID: TTranslation<typeof DRIFT_LABEL_EN> = {
	ok: "Tidak bergeser",
	drift: "Mungkin bergeser",
	insufficient: "Hasil terlalu sedikit",
};
