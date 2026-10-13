import { useEffect, useState } from "react";
import type { TPhotoRef } from "@/lib/queue/types";
import { DEVICE_BUNDLE } from "@/lib/vision/bundle";
import { decodePhoto } from "@/lib/vision/decode";
import { screenPixels } from "@/lib/vision/screen";
import type { TDeviceScreening } from "@/lib/vision/types";
import { logger } from "@/state/services";

export const DEVICE_STATUS = {
	IDLE: "idle",
	RUNNING: "running",
	READY: "ready",
	UNAVAILABLE: "unavailable",
} as const;
export type TDeviceStatus = (typeof DEVICE_STATUS)[keyof typeof DEVICE_STATUS];

export type TDeviceScreeningState = { status: TDeviceStatus; result: TDeviceScreening | null };

const IDLE: TDeviceScreeningState = { status: DEVICE_STATUS.IDLE, result: null };

export const screenOnDevice = async (photo: TPhotoRef): Promise<TDeviceScreening | null> => {
	const pixels = await decodePhoto(photo);
	return pixels === null ? null : screenPixels(DEVICE_BUNDLE, pixels);
};

export const useDeviceScreening = (photo: TPhotoRef | null): TDeviceScreeningState => {
	const [state, setState] = useState<TDeviceScreeningState>(IDLE);
	useEffect(() => {
		if (photo === null) {
			setState(IDLE);
			return;
		}
		let active = true;
		setState({ status: DEVICE_STATUS.RUNNING, result: null });
		screenOnDevice(photo)
			.then((result): void => {
				if (active) {
					setState({ status: result ? DEVICE_STATUS.READY : DEVICE_STATUS.UNAVAILABLE, result });
				}
			})
			.catch((cause: unknown): void => {
				logger.warn("capture.device_screening_failed", { cause: String(cause) });
				if (active) {
					setState({ status: DEVICE_STATUS.UNAVAILABLE, result: null });
				}
			});
		return (): void => {
			active = false;
		};
	}, [photo]);
	return state;
};
