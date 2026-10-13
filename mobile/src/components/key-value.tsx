import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { COLOR, SPACE } from "@/theme/tokens";

export type TKeyValueProps = { label: string; value: string; testID?: string };

export const KeyValue: FC<TKeyValueProps> = (props): ReactElement => (
	<View style={styles.row} testID={props.testID}>
		<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
			{props.label}
		</AppText>
		<AppText variant={TEXT_VARIANT.LABEL} bold align="right">
			{props.value}
		</AppText>
	</View>
);

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "baseline",
		gap: SPACE.MD,
		paddingVertical: SPACE.XS,
		borderBottomWidth: 1,
		borderBottomColor: COLOR.SANDSTONE,
	},
});
