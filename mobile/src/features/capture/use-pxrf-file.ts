import { useState } from "react";
import { previewPxrf, type TPxrfPreview } from "@/lib/pxrf-preview";
import { pickCsv } from "@/state/pick-csv";
import { logger } from "@/state/services";

export type TPxrfFile = { name: string; text: string; preview: TPxrfPreview };

export const usePxrfFile = (): { file: TPxrfFile | null; attach: () => void; remove: () => void } => {
	const [file, setFile] = useState<TPxrfFile | null>(null);
	const attach = (): void => {
		pickCsv()
			.then((picked): void => {
				if (picked) {
					setFile({ ...picked, preview: previewPxrf(picked.text) });
				}
			})
			.catch((cause: unknown): void => logger.warn("capture.pxrf_failed", { cause: String(cause) }));
	};
	return { file, attach, remove: (): void => setFile(null) };
};
