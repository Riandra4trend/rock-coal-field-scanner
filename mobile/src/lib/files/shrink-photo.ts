import { loadImage } from "@/lib/files/load-image";
import { readBase64 } from "@/lib/files/read-file";
import type { TPhotoRef } from "@/lib/queue/types";
import { MEDIA_TYPE } from "@/shared/domain";

const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.85;
const CANVAS_2D = "2d";
const CANVAS = "canvas";

const asDataUrl = async (photo: TPhotoRef, image: HTMLImageElement): Promise<TPhotoRef> => ({
	...photo,
	uri: `data:${photo.mediaType};base64,${await readBase64(photo.uri)}`,
	base64: null,
	width: image.naturalWidth,
	height: image.naturalHeight,
});

const downscaled = (photo: TPhotoRef, image: HTMLImageElement, scale: number): TPhotoRef => {
	const width = Math.round(image.naturalWidth * scale);
	const height = Math.round(image.naturalHeight * scale);
	const canvas = document.createElement(CANVAS);
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext(CANVAS_2D);
	if (context === null) {
		return photo;
	}
	context.drawImage(image, 0, 0, width, height);
	return {
		uri: canvas.toDataURL(MEDIA_TYPE.JPEG, JPEG_QUALITY),
		mediaType: MEDIA_TYPE.JPEG,
		base64: null,
		width,
		height,
	};
};

export const shrinkPhoto = async (photo: TPhotoRef): Promise<TPhotoRef> => {
	const image = await loadImage(photo.uri);
	const scale = MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight, 1);
	return scale >= 1 ? asDataUrl(photo, image) : downscaled(photo, image, scale);
};
