import { Directory, File, Paths } from "expo-file-system";

const KEEP_DIRECTORY = "captures";

export const readBase64 = async (uri: string): Promise<string> => new File(uri).base64();

export const readText = async (uri: string): Promise<string> => new File(uri).text();

export const keepFile = async (uri: string): Promise<string> => {
	const directory = new Directory(Paths.document, KEEP_DIRECTORY);
	directory.create({ intermediates: true, idempotent: true });
	const source = new File(uri);
	const target = new File(directory, `${Date.now()}-${source.name}`);
	await source.copy(target);
	return target.uri;
};

export const discardFile = async (uri: string): Promise<void> => {
	const file = new File(uri);
	if (file.exists) {
		file.delete();
	}
};
