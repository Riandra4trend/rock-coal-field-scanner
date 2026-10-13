import { useEffect } from "react";
import { DEFAULTS } from "@/shared/config";
import { syncNow } from "@/state/actions";

export const useAutoSync = (ready: boolean): void => {
	useEffect(() => {
		if (!ready) {
			return;
		}
		void syncNow(false);
		const timer = setInterval((): void => {
			void syncNow(false);
		}, DEFAULTS.AUTO_SYNC_MS);
		return (): void => clearInterval(timer);
	}, [ready]);
};
