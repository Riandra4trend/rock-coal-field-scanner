import { loadImage } from "@/lib/files/load-image";
import type { TPhotoRef } from "@/lib/queue/types";
import { decodeJpeg } from "@/lib/vision/jpeg";
import type { TPixels } from "@/lib/vision/types";
import { MEDIA_TYPE } from "@/shared/domain";

const RGBA = 4;
const CANVAS = "canvas";
const CANVAS_2D = "2d";

const bytesOf = async (uri: string): Promise<Uint8Array> =>
	new Uint8Array(await (await fetch(uri)).arrayBuffer());

const decodeWithCanvas = async (uri: string): Promise<TPixels | null> => {
	const image = await loadImage(uri);
	const canvas = document.createElement(CANVAS);
	canvas.width = image.naturalWidth;
	canvas.height = image.naturalHeight;
	const context = canvas.getContext(CANVAS_2D);
	if (context === null) {
		return null;
	}
	context.drawImage(image, 0, 0);
	const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
	return { width: canvas.width, height: canvas.height, channels: RGBA, data: pixels.data };
};

export const decodePhoto = async (photo: TPhotoRef): Promise<TPixels | null> =>
	photo.mediaType === MEDIA_TYPE.JPEG ? decodeJpeg(await bytesOf(photo.uri)) : decodeWithCanvas(photo.uri);
