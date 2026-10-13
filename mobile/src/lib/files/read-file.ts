const DATA_URL_PREFIX = /^data:[^;]+;base64,/;

const blobToBase64 = (blob: Blob): Promise<string> =>
	new Promise((resolve, reject): void => {
		const reader = new FileReader();
		reader.onload = (): void => resolve(String(reader.result).replace(DATA_URL_PREFIX, ""));
		reader.onerror = (): void => reject(reader.error);
		reader.readAsDataURL(blob);
	});

export const readBase64 = async (uri: string): Promise<string> =>
	blobToBase64(await (await fetch(uri)).blob());

export const readText = async (uri: string): Promise<string> => (await fetch(uri)).text();

export const keepFile = async (uri: string): Promise<string> => uri;

export const discardFile = async (_uri: string): Promise<void> => undefined;
