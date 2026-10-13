import { router } from "expo-router";

export const goBack = (fallback: string): void => {
	if (router.canGoBack()) {
		router.back();
		return;
	}
	router.replace(fallback);
};
