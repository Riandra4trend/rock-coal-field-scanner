import { File } from "expo-file-system";
import type { TPhotoRef } from "@/lib/queue/types";
import { decodeJpeg } from "@/lib/vision/jpeg";
import type { TPixels } from "@/lib/vision/types";
import { MEDIA_TYPE } from "@/shared/domain";

export const decodePhoto = async (photo: TPhotoRef): Promise<TPixels | null> =>
	photo.mediaType === MEDIA_TYPE.JPEG ? decodeJpeg(await new File(photo.uri).bytes()) : null;
