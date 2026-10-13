import * as DocumentPicker from "expo-document-picker";
import { readText } from "@/lib/files/read-file";

export type TPickedCsv = { name: string; text: string };

const CSV_TYPES = ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel"];

export const pickCsv = async (): Promise<TPickedCsv | null> => {
	const result = await DocumentPicker.getDocumentAsync({
		type: CSV_TYPES,
		copyToCacheDirectory: true,
		multiple: false,
	});
	const asset = result.canceled ? undefined : result.assets[0];
	if (!asset) {
		return null;
	}
	const text = asset.file ? await asset.file.text() : await readText(asset.uri);
	return { name: asset.name, text };
};
