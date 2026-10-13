import { type BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import { type FC, type ReactElement, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { Screen } from "@/components/screen";
import { isValidSampleId, normalizeSampleId } from "@/lib/validation/sample-id";
import { SCAN_MESSAGE } from "@/messages/capture/scan-message";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { ROUTE } from "@/shared/config";
import { setScannedId } from "@/state/actions";
import { goBack } from "@/state/navigation";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

const BARCODE_TYPES = ["qr", "code128", "code39", "datamatrix"] as const;

export const ScanScreen: FC = (): ReactElement => {
	const [permission, requestPermission] = useCameraPermissions();
	const handled = useRef(false);
	const granted = permission?.granted === true;

	const onScanned = (result: BarcodeScanningResult): void => {
		const sampleId = normalizeSampleId(result.data);
		if (handled.current || !isValidSampleId(sampleId)) {
			return;
		}
		handled.current = true;
		setScannedId(sampleId);
		goBack(ROUTE.CAPTURE);
	};

	return (
		<Screen
			title={SCAN_MESSAGE.TITLE}
			subtitle={SCAN_MESSAGE.SUBTITLE}
			action={
				granted ? (
					<SecondaryButton
						label={COMMON_MESSAGE.BACK}
						icon="arrow-left"
						onPress={(): void => goBack(ROUTE.CAPTURE)}
					/>
				) : (
					<PrimaryButton
						label={SCAN_MESSAGE.ALLOW_CAMERA}
						icon="camera"
						onPress={(): void => {
							void requestPermission();
						}}
					/>
				)
			}
		>
			{granted ? (
				<View style={styles.frame}>
					<CameraView
						style={styles.camera}
						facing="back"
						barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
						onBarcodeScanned={onScanned}
					/>
				</View>
			) : (
				<AppText color={COLOR.BASALT_MUTED}>{SCAN_MESSAGE.PERMISSION}</AppText>
			)}
			<AppText color={COLOR.BASALT_MUTED}>{SCAN_MESSAGE.FALLBACK}</AppText>
		</Screen>
	);
};

const styles = StyleSheet.create({
	frame: {
		borderRadius: RADIUS.LG,
		overflow: "hidden",
		borderWidth: 2,
		borderColor: COLOR.BASALT,
		gap: SPACE.SM,
	},
	camera: { width: "100%", aspectRatio: 3 / 4 },
});
