import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Icon } from "@/components/icon";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { COLOR, SPACE } from "@/theme/tokens";

export const IndicativeBanner: FC = (): ReactElement => (
	<View style={styles.banner} accessibilityRole="header" testID="indicative-banner">
		<Icon name="alert-octagon-outline" size={20} color={COLOR.CHALK} />
		<AppText variant={TEXT_VARIANT.LABEL} bold color={COLOR.CHALK}>
			{COMMON_MESSAGE.BANNER}
		</AppText>
	</View>
);

const styles = StyleSheet.create({
	banner: {
		backgroundColor: COLOR.COAL,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: SPACE.SM,
		paddingHorizontal: SPACE.LG,
		paddingVertical: SPACE.SM,
	},
});
