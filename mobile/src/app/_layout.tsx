import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { FC, ReactElement } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { IndicativeBanner } from "@/components/indicative-banner";
import { useAppState } from "@/hooks/use-app-state";
import { useBootstrap } from "@/hooks/use-bootstrap";
import { COLOR } from "@/theme/tokens";

const RootLayout: FC = (): ReactElement => {
	const ready = useBootstrap();
	const locale = useAppState((state) => state.settings.locale);
	return (
		<SafeAreaProvider>
			<SafeAreaView style={styles.safe} edges={["top"]}>
				<StatusBar style="light" />
				<IndicativeBanner />
				<View style={styles.body}>
					{ready ? (
						<Stack key={locale} screenOptions={{ headerShown: false, contentStyle: styles.content }} />
					) : (
						<ActivityIndicator style={styles.loading} color={COLOR.BASALT} size="large" />
					)}
				</View>
			</SafeAreaView>
		</SafeAreaProvider>
	);
};

const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: COLOR.COAL },
	body: { flex: 1, backgroundColor: COLOR.CHALK },
	content: { backgroundColor: COLOR.CHALK },
	loading: { flex: 1 },
});

export default RootLayout;
