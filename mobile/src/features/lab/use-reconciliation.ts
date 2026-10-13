import { useState } from "react";
import { useApi, useAppState } from "@/hooks/use-app-state";
import { type TRemote, useRemote } from "@/hooks/use-remote";
import type { TApiError } from "@/lib/api/errors";
import type { TLabImport, TReconciliation } from "@/lib/api/lab-types";
import { fillTemplate } from "@/lib/format";
import { LAB_MESSAGE } from "@/messages/lab/message";
import { pickCsv } from "@/state/pick-csv";
import { logger } from "@/state/services";

export type TReconciliationView = {
	siteId: string;
	remote: TRemote<TReconciliation>;
	reload: () => void;
	importing: boolean;
	notice: string | null;
	importError: TApiError | null;
	importResults: () => void;
};

export const importNotice = (result: TLabImport, siteId: string): string => {
	const version = result.calibration_versions[siteId] ?? null;
	const summary =
		version === null
			? fillTemplate(LAB_MESSAGE.IMPORT_DONE_NO_REFIT, { imported: result.imported, updated: result.updated })
			: fillTemplate(LAB_MESSAGE.IMPORT_DONE, {
					imported: result.imported,
					updated: result.updated,
					version,
				});
	const first = result.issues[0];
	return first
		? `${summary} ${fillTemplate(LAB_MESSAGE.IMPORT_ISSUES, { count: result.issues.length, row: first.row, column: first.column, message: first.message })}`
		: summary;
};

export const useReconciliation = (): TReconciliationView => {
	const api = useApi();
	const siteId = useAppState((state) => state.settings.siteId);
	const { state, reload } = useRemote(() => api.reconciliation(siteId), siteId);
	const [importing, setImporting] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const [importError, setImportError] = useState<TApiError | null>(null);

	const run = async (): Promise<void> => {
		const picked = await pickCsv();
		if (!picked) {
			return;
		}
		setImporting(true);
		setImportError(null);
		const result = await api.importLab(picked.text);
		setImporting(false);
		if (!result.ok) {
			setImportError(result.error);
			return;
		}
		setNotice(importNotice(result.data, siteId));
		reload();
	};

	return {
		siteId,
		remote: state,
		reload,
		importing,
		notice,
		importError,
		importResults: (): void => {
			run().catch((cause: unknown): void => {
				setImporting(false);
				logger.warn("lab.import_failed", { cause: String(cause) });
			});
		},
	};
};
