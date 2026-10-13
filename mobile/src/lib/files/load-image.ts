const DECODE_FAILED = "photo could not be decoded";

export const loadImage = (uri: string): Promise<HTMLImageElement> =>
	new Promise((resolve, reject): void => {
		const image = new window.Image();
		image.onload = (): void => resolve(image);
		image.onerror = (): void => reject(new Error(DECODE_FAILED));
		image.src = uri;
	});
