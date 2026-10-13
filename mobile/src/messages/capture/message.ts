import { localized } from "@/lib/i18n/locale";
import {
	CAPTURE_MESSAGE_ID,
	MEASUREMENT_ERROR_MESSAGE_ID,
	SAMPLE_ID_ERROR_MESSAGE_ID,
} from "@/messages/capture/message.id";

export const CAPTURE_MESSAGE_EN = {
	TITLE: "New sample",
	SUBTITLE: "Label, photograph, measure. Everything is saved on this phone first.",
	PHOTO_LABEL: "Sample photo",
	PHOTO_HINT: "Fill the frame with a fresh, dry face. Avoid glare and shadow.",
	TAKE_PHOTO: "Take photo",
	CHOOSE_PHOTO: "Choose image",
	REPLACE_PHOTO: "Replace",
	PHOTO_SIZE: "{width} x {height} px",
	SAMPLE_ID_LABEL: "Sample ID",
	SAMPLE_ID_HINT: "Scan the bag label or type it.",
	SAMPLE_ID_PLACEHOLDER: "CP-26-0000",
	SCAN_LABEL: "Scan label",
	BLOCK_LABEL: "Pit block or trench",
	BLOCK_PLACEHOLDER: "PB-05",
	LOCATION_LABEL: "Position",
	LOCATION_WAITING: "Getting a GPS fix",
	LOCATION_DENIED: "Location permission is off. The sample saves without a position.",
	LOCATION_UNAVAILABLE: "No GPS fix yet.",
	LOCATION_REFRESH: "Refresh GPS",
	LOCATION_ACCURACY: "within {metres} m",
	MEASUREMENTS_TITLE: "Field measurements",
	MEASUREMENTS_HINT: "Optional. From the field moisture and proximate kit.",
	BASIS_LABEL: "Values reported",
	BASIS_AR: "As received",
	BASIS_AD: "Air dried",
	TOTAL_MOISTURE: "Total moisture",
	AIR_DRIED_MOISTURE: "Air-dried moisture",
	ASH: "Ash",
	VOLATILE_MATTER: "Volatile matter",
	FIXED_CARBON: "Fixed carbon, by difference",
	FIXED_CARBON_MEASURED: "Fixed carbon",
	FIXED_CARBON_HINT: "Optional. Only if the kit reports it; it must close the analysis to 100%.",
	TOTAL_SULFUR: "Total sulfur",
	TOTAL_SULFUR_HINT: "Optional. Used for the Parr mineral matter terms.",
	DEVICE_TITLE: "Screened on this phone",
	DEVICE_RUNNING: "Screening the photo on this phone",
	DEVICE_NOTE:
		"Indicative, computed offline by model {version} at {coverage} target coverage. The server screens the photo again when the sample syncs.",
	DEVICE_UNAVAILABLE:
		"On-phone screening is not available for this photo. The server screens it when the sample syncs.",
	DEVICE_NO_CLASS: "No class passed its threshold; this is only the most likely class.",
	DEVICE_UNFAMILIAR: "This photo does not look like the training photos. Treat the classes as unreliable.",
	PXRF_TITLE: "Handheld XRF",
	PXRF_HINT: "Optional. Attach the instrument's CSV export for this sample.",
	PXRF_ATTACH: "Attach CSV",
	PXRF_REMOVE: "Remove",
	PXRF_SUMMARY: "{readings} readings, elements {elements}",
	PXRF_OTHER_SAMPLE: "This file names another sample ID: {ids}",
	NOTES_LABEL: "Notes",
	NOTES_PLACEHOLDER: "Seam, depth, anything the lab should know",
	SAVE: "Save sample",
	SAVING: "Saving",
	SAVED_TITLE: "Saved on this phone",
	SAVED_BODY: "It syncs automatically when there is signal.",
	VIEW_SAMPLE: "Open sample",
	NOTHING_TO_SAVE: "Add a photo, field values or a pXRF file before saving.",
	DUPLICATE_ID: "A sample with this ID is already waiting to sync.",
	STORAGE_FULL: "This phone has no room left for the sample. Sync, then remove synced samples in Settings.",
	FIX_ERRORS: "Check the highlighted fields.",
} as const;

export const MEASUREMENT_ERROR_MESSAGE_EN = {
	required: "Required",
	not_a_number: "Enter a number, like 31.6",
	range: "Must be at least 0 and below 100",
	exceeds_100: "Moisture, ash and volatile matter add up to more than 100%",
	not_closed: "Moisture, ash, volatile matter and fixed carbon must total 100% (within 0.5)",
} as const;

export const SAMPLE_ID_ERROR_MESSAGE_EN = {
	INVALID: "Use capital letters, digits and hyphens, like CP-26-0142",
} as const;

export const CAPTURE_MESSAGE = localized(CAPTURE_MESSAGE_EN, CAPTURE_MESSAGE_ID);
export const MEASUREMENT_ERROR_MESSAGE = localized(
	MEASUREMENT_ERROR_MESSAGE_EN,
	MEASUREMENT_ERROR_MESSAGE_ID,
);
export const SAMPLE_ID_ERROR_MESSAGE = localized(SAMPLE_ID_ERROR_MESSAGE_EN, SAMPLE_ID_ERROR_MESSAGE_ID);
