import { useEffect, useState } from "react";
import { match } from "ts-pattern";
import { type TDeviceScreeningState, useDeviceScreening } from "@/features/capture/use-device-screening";
import { type TLocationState, useLocation } from "@/features/capture/use-location";
import { type TMeasurementsHandle, useMeasurements } from "@/features/capture/use-measurements";
import { usePhotoPicker } from "@/features/capture/use-photo-picker";
import { type TPxrfFile, usePxrfFile } from "@/features/capture/use-pxrf-file";
import { useAppState } from "@/hooks/use-app-state";
import { ENQUEUE_FAILURE, type TEnqueueFailure } from "@/lib/queue/queue";
import type { TPhotoRef } from "@/lib/queue/types";
import { isValidSampleId, normalizeSampleId } from "@/lib/validation/sample-id";
import { CAPTURE_MESSAGE, SAMPLE_ID_ERROR_MESSAGE } from "@/messages/capture/message";
import { saveCapture, setScannedId } from "@/state/actions";

export type TCaptureForm = {
	sampleId: string;
	setSampleId: (value: string) => void;
	sampleIdError: string | null;
	pitBlock: string;
	setPitBlock: (value: string) => void;
	notes: string;
	setNotes: (value: string) => void;
	measurements: TMeasurementsHandle;
	photo: TPhotoRef | null;
	device: TDeviceScreeningState;
	takePhoto: () => void;
	choosePhoto: () => void;
	location: TLocationState;
	refreshLocation: () => void;
	pxrf: TPxrfFile | null;
	attachPxrf: () => void;
	removePxrf: () => void;
	saving: boolean;
	formError: string | null;
	savedId: string | null;
	save: () => void;
};

const enqueueFailureText = (reason: TEnqueueFailure): string =>
	match(reason)
		.with(ENQUEUE_FAILURE.DUPLICATE_ID, () => CAPTURE_MESSAGE.DUPLICATE_ID)
		.with(ENQUEUE_FAILURE.STORAGE_FULL, () => CAPTURE_MESSAGE.STORAGE_FULL)
		.exhaustive();

export const useCaptureForm = (): TCaptureForm => {
	const settings = useAppState((state) => state.settings);
	const scannedId = useAppState((state) => state.scannedId);
	const [sampleId, setSampleId] = useState("");
	const [pitBlock, setPitBlock] = useState("");
	const [notes, setNotes] = useState("");
	const [photo, setPhoto] = useState<TPhotoRef | null>(null);
	const [attempted, setAttempted] = useState(false);
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);
	const [savedId, setSavedId] = useState<string | null>(null);
	const measurements = useMeasurements();
	const { location, refresh } = useLocation();
	const pxrf = usePxrfFile();
	const picker = usePhotoPicker(setPhoto);
	const device = useDeviceScreening(photo);

	useEffect(() => {
		if (scannedId) {
			setSampleId(scannedId);
			setScannedId(null);
		}
	}, [scannedId]);

	const normalized = normalizeSampleId(sampleId);
	const idValid = isValidSampleId(normalized);
	const showIdError = (attempted || sampleId.length > 3) && !idValid;

	const save = async (): Promise<void> => {
		setAttempted(true);
		const measured = measurements.result.ok ? measurements.result.value : null;
		const hasContent = photo !== null || measured !== null || pxrf.file !== null;
		const blocker = match({ idValid, measurementsOk: measurements.result.ok, hasContent })
			.with({ idValid: false }, () => CAPTURE_MESSAGE.FIX_ERRORS)
			.with({ measurementsOk: false }, () => CAPTURE_MESSAGE.FIX_ERRORS)
			.with({ hasContent: false }, () => CAPTURE_MESSAGE.NOTHING_TO_SAVE)
			.otherwise(() => null);
		setFormError(blocker);
		if (blocker !== null || !measurements.result.ok) {
			return;
		}
		setSaving(true);
		const result = await saveCapture({
			sampleId: normalized,
			siteId: settings.siteId,
			capturedAt: new Date().toISOString(),
			capturedBy: settings.samplerName || null,
			pitBlock: pitBlock.trim().toUpperCase() || null,
			location: location.point,
			photo,
			fieldProximate: measurements.result.value,
			pxrfCsv: pxrf.file?.text ?? null,
			pxrfFileName: pxrf.file?.name ?? null,
			notes: notes.trim() || null,
			deviceScreening: device.result,
		});
		setSaving(false);
		if (!result.ok) {
			setFormError(enqueueFailureText(result.reason));
			return;
		}
		setSavedId(normalized);
		setSampleId("");
		setNotes("");
		setPhoto(null);
		setAttempted(false);
		measurements.clear();
		pxrf.remove();
	};

	return {
		sampleId,
		setSampleId: (value): void => {
			setSampleId(value);
			setSavedId(null);
		},
		sampleIdError: showIdError ? SAMPLE_ID_ERROR_MESSAGE.INVALID : null,
		pitBlock,
		setPitBlock,
		notes,
		setNotes,
		measurements,
		photo,
		device,
		takePhoto: picker.take,
		choosePhoto: picker.choose,
		location,
		refreshLocation: refresh,
		pxrf: pxrf.file,
		attachPxrf: pxrf.attach,
		removePxrf: pxrf.remove,
		saving,
		formError,
		savedId,
		save: (): void => {
			void save();
		},
	};
};
