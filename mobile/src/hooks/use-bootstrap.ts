import { AtkinsonHyperlegible_400Regular } from "@expo-google-fonts/atkinson-hyperlegible/400Regular";
import { AtkinsonHyperlegible_700Bold } from "@expo-google-fonts/atkinson-hyperlegible/700Bold";
import { useFonts } from "expo-font";
import { useEffect } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useAutoSync } from "@/hooks/use-auto-sync";
import { initialize } from "@/state/actions";
import { logger } from "@/state/services";
import { FONT } from "@/theme/tokens";

export const useBootstrap = (): boolean => {
	const [fontsLoaded] = useFonts({
		[FONT.REGULAR]: AtkinsonHyperlegible_400Regular,
		[FONT.BOLD]: AtkinsonHyperlegible_700Bold,
	});
	const ready = useAppState((state) => state.ready);
	useEffect(() => {
		initialize().catch((cause: unknown): void => logger.error("app.start_failed", { cause: String(cause) }));
	}, []);
	useAutoSync(ready);
	return fontsLoaded && ready;
};
