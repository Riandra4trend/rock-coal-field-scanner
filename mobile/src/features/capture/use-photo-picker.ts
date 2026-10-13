import * as ImagePicker from "expo-image-picker";
import { match, P } from "ts-pattern";
import { keepFile } from "@/lib/files/read-file";
import { shrinkPhoto } from "@/lib/files/shrink-photo";
import type { TPhotoRef } from "@/lib/queue/types";
import { MEDIA_TYPE, type TMediaType } from "@/shared/domain";
import { logger } from "@/state/services";

const PHOTO_QUALITY = 0.7;
const SOURCE = { CAMERA: "camera", LIBRARY: "library" } as const;
type TSource = (typeof SOURCE)[keyof typeof SOURCE];

const toMediaType = (mime: string | null | undefined): TMediaType =>
	match(mime)
		.with(MEDIA_TYPE.PNG, () => MEDIA_TYPE.PNG)
		.with(MEDIA_TYPE.WEBP, () => MEDIA_TYPE.WEBP)
		.with(P.nullish, P.string, () => MEDIA_TYPE.JPEG)
		.exhaustive();

const launch = async (source: TSource): Promise<ImagePicker.ImagePickerResult> => {
	const options: ImagePicker.ImagePickerOptions = {
		mediaTypes: ["images"],
		quality: PHOTO_QUALITY,
		base64: false,
		exif: false,
	};
	if (source === SOURCE.LIBRARY) {
		return ImagePicker.launchImageLibraryAsync(options);
	}
	await ImagePicker.requestCameraPermissionsAsync();
	return ImagePicker.launchCameraAsync(options);
};

export const usePhotoPicker = (
	onPicked: (photo: TPhotoRef) => void,
): { take: () => void; choose: () => void } => {
	const pick = async (source: TSource): Promise<void> => {
		const result = await launch(source);
		const asset = result.canceled ? undefined : result.assets[0];
		if (!asset) {
			return;
		}
		const photo = await shrinkPhoto({
			uri: await keepFile(asset.uri),
			mediaType: toMediaType(asset.mimeType),
			base64: null,
			width: asset.width,
			height: asset.height,
		});
		onPicked(photo);
	};
	const run = (source: TSource): void => {
		pick(source).catch((cause: unknown): void =>
			logger.warn("capture.photo_failed", { source, cause: String(cause) }),
		);
	};
	return { take: (): void => run(SOURCE.CAMERA), choose: (): void => run(SOURCE.LIBRARY) };
};
