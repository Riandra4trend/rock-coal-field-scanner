import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import type { TGeoPoint } from "@/lib/api/types";

export const LOCATION_STATUS = {
	WAITING: "waiting",
	READY: "ready",
	DENIED: "denied",
	UNAVAILABLE: "unavailable",
} as const;
export type TLocationStatus = (typeof LOCATION_STATUS)[keyof typeof LOCATION_STATUS];

export type TLocationState = { status: TLocationStatus; point: TGeoPoint | null };

const COORDINATE_DIGITS = 6;

const round = (value: number): number => Number(value.toFixed(COORDINATE_DIGITS));

const locate = async (): Promise<TLocationState> => {
	const permission = await Location.requestForegroundPermissionsAsync();
	if (!permission.granted) {
		return { status: LOCATION_STATUS.DENIED, point: null };
	}
	const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
	const accuracy = position.coords.accuracy;
	return {
		status: LOCATION_STATUS.READY,
		point: {
			latitude: round(position.coords.latitude),
			longitude: round(position.coords.longitude),
			accuracy_m: accuracy === null ? null : Math.round(accuracy * 10) / 10,
		},
	};
};

export const useLocation = (): { location: TLocationState; refresh: () => void } => {
	const [location, setLocation] = useState<TLocationState>({ status: LOCATION_STATUS.WAITING, point: null });
	const [generation, setGeneration] = useState(0);
	useEffect(() => {
		let active = true;
		setLocation((previous) => ({ status: LOCATION_STATUS.WAITING, point: previous.point }));
		locate()
			.then((next): void => {
				if (active) {
					setLocation(next);
				}
			})
			.catch((): void => {
				if (active) {
					setLocation({ status: LOCATION_STATUS.UNAVAILABLE, point: null });
				}
			});
		return (): void => {
			active = false;
		};
	}, [generation]);
	const refresh = useCallback((): void => setGeneration((value) => value + 1), []);
	return { location, refresh };
};
