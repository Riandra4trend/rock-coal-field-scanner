import { localized } from "@/lib/i18n/locale";
import { CUSTODY_LABEL_ID, FLAG_LEVEL_LABEL_ID, RESULT_MESSAGE_ID } from "@/messages/result/message.id";

export const RESULT_MESSAGE_EN = {
	TITLE: "Screening result",
	SUBTITLE:
		"What the photo, field values and pXRF readings indicate, with their uncertainty. The lab decides.",
	CAPTURED: "Captured {time}",
	SAMPLER: "Sampler",
	BLOCK: "Block",
	POSITION: "Position",
	ACCURACY: "within {metres} m",
	ROCK_TITLE: "Rock type",
	PREDICTION_SET: "Prediction set at {coverage} target coverage",
	SET_EXPLAINER:
		"For photos taken like the calibration photos, the true class is in this set about {coverage} of the time. More than one class means the photo alone cannot decide.",
	SCORES: "Model scores",
	UNFAMILIAR: "This photo does not look like the training photos. Treat these classes as unreliable.",
	NO_CLASS_PASSED:
		"No class passed its threshold: the photo is unlike the calibration photos, so only the most likely class is shown.",
	ON_PHONE_TITLE: "Screened on this phone before sync",
	MODEL_NOTE: "Model {version}, trained on synthetic textures. Field accuracy is unknown.",
	COAL_TITLE: "Calorific value estimate",
	GAR: "GAR, gross as received",
	GAD: "GAD, gross air dried",
	NAR: "NAR, net as received",
	DRY: "Gross, dry basis",
	DAF: "Gross, dry ash free",
	MJ: "GAR in MJ/kg",
	INTERVAL_LEVEL: "{level} prediction interval",
	CALIBRATION: "Site calibration v{version}, {pairs} field-to-lab pairs",
	NO_CALIBRATION: "No calorific estimate yet",
	RANK_TITLE: "ASTM D388 rank",
	RANK_AT_ESTIMATE: "At the estimate",
	RANK_CANDIDATES: "Possible across the interval",
	FIXED_CARBON_DMMF: "Fixed carbon, dmmf",
	BTU_MMMF: "Moist mmf gross value",
	BED_MOISTURE: "Bed moisture used",
	MINERAL_TITLE: "Mineral flags from pXRF",
	SHOTS: "{above} of {total} shots above {threshold}",
	SHOTS_DETECTED: "detected in {above} of {total} shots",
	MAX: "Highest {value}",
	LOD: "Detection limit {value}",
	CUSTODY_TITLE: "Chain of custody",
	LAB_TITLE: "Laboratory comparison",
	LAB_GAR: "Lab GAR",
	RESIDUAL: "Estimate minus lab",
	INSIDE: "Lab value inside the interval",
	OUTSIDE: "Lab value outside the interval",
	LITHOLOGY: "Logged lithology",
	IN_SET: "In the prediction set",
	NOT_IN_SET: "Not in the prediction set",
	PXRF: "pXRF",
	SEND_TO_LAB: "Send to lab",
	SENDING: "Sending",
	BATCH_LABEL: "Lab batch",
	BATCH_PLACEHOLDER: "LAB-2610-E",
	PENDING_TITLE: "Waiting to sync",
	PENDING_BODY: "Screening runs on the server when this sample syncs. It is safe on this phone until then.",
	REJECTED_TITLE: "The server refused this sample",
	NOT_FOUND: "This sample is not on the server or on this phone.",
	FIELD_VALUES: "Field values",
	FIELD_SUMMARY_AR: "As received: moisture {moisture}%, ash {ash}%, volatile matter {volatile}%",
	FIELD_SUMMARY_AD:
		"Air dried: moisture {moisture}%, ash {ash}%, volatile matter {volatile}%; total moisture {total}%",
} as const;

export const CUSTODY_LABEL_EN = {
	captured: "Captured",
	synced: "Synced to server",
	dispatched: "Sent to lab",
	assay_reported: "Lab result received",
} as const;

export const FLAG_LEVEL_LABEL_EN = {
	not_detected: "Not detected",
	inconclusive: "Inconclusive",
	background: "Background",
	borderline: "Borderline",
	indicative: "Indicative",
	strong: "Strong",
} as const;

export const RESULT_MESSAGE = localized(RESULT_MESSAGE_EN, RESULT_MESSAGE_ID);
export const CUSTODY_LABEL = localized(CUSTODY_LABEL_EN, CUSTODY_LABEL_ID);
export const FLAG_LEVEL_LABEL = localized(FLAG_LEVEL_LABEL_EN, FLAG_LEVEL_LABEL_ID);
