import { A } from "@mobily/ts-belt";
import { useState } from "react";
import { useApi, useAppState } from "@/hooks/use-app-state";
import { REMOTE_STATUS, useRemote } from "@/hooks/use-remote";
import type { THealth, TSite } from "@/lib/api/lab-types";
import { isLocale, type TLocale } from "@/lib/i18n/locale";
import { countByStatus, pendingCount } from "@/lib/queue/queue";
import type { TQueueCounts } from "@/lib/queue/types";
import { SITE } from "@/shared/config";
import { removeSynced, updateSettings } from "@/state/actions";
import { APP_VERSION } from "@/state/services";

export type TSettingsForm = {
	apiUrl: string;
	setApiUrl: (value: string) => void;
	siteId: string;
	setSiteId: (value: string) => void;
	samplerName: string;
	setSamplerName: (value: string) => void;
	locale: TLocale;
	setLocale: (value: string) => void;
	siteIds: string[];
	health: THealth | null;
	serverReachable: boolean | null;
	counts: TQueueCounts;
	pending: number;
	appVersion: string;
	notice: string | null;
	save: (savedText: string) => void;
	clearSynced: (clearedText: string) => void;
};

const KNOWN_SITES: string[] = [SITE.COAL, SITE.MINERAL];

const siteIdsFrom = (sites: TSite[] | null): string[] => [
	...A.uniq([...KNOWN_SITES, ...A.map(sites ?? [], (site) => site.site_id)]),
];

export const useSettingsForm = (): TSettingsForm => {
	const api = useApi();
	const settings = useAppState((state) => state.settings);
	const queue = useAppState((state) => state.queue);
	const [apiUrl, setApiUrl] = useState(settings.apiUrl);
	const [siteId, setSiteId] = useState(settings.siteId);
	const [samplerName, setSamplerName] = useState(settings.samplerName);
	const [locale, setLocale] = useState<TLocale>(settings.locale);
	const [notice, setNotice] = useState<string | null>(null);
	const health = useRemote(() => api.health(), settings.apiUrl);
	const sites = useRemote(() => api.sites(), settings.apiUrl);
	const counts = countByStatus(queue);
	return {
		apiUrl,
		setApiUrl,
		siteId,
		setSiteId,
		samplerName,
		setSamplerName,
		locale,
		setLocale: (value): void => setLocale(isLocale(value) ? value : locale),
		siteIds: siteIdsFrom(sites.state.status === REMOTE_STATUS.SUCCESS ? sites.state.data : null),
		health: health.state.status === REMOTE_STATUS.SUCCESS ? health.state.data : null,
		serverReachable:
			health.state.status === REMOTE_STATUS.LOADING ? null : health.state.status === REMOTE_STATUS.SUCCESS,
		counts,
		pending: pendingCount(counts),
		appVersion: APP_VERSION,
		notice,
		save: (savedText): void => {
			updateSettings({ apiUrl, siteId, samplerName, locale });
			setNotice(savedText);
		},
		clearSynced: (clearedText): void => {
			void removeSynced().then((): void => setNotice(clearedText));
		},
	};
};
