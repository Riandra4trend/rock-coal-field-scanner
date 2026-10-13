import type { FC, ReactElement, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Icon, type TIconName } from "@/components/icon";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TCardProps = {
	title?: string;
	icon?: TIconName;
	aside?: ReactNode;
	children: ReactNode;
	testID?: string;
};

export const Card: FC<TCardProps> = (props): ReactElement => (
	<View style={styles.card} testID={props.testID}>
		{props.title ? (
			<View style={styles.header}>
				<View style={styles.titleRow}>
					{props.icon ? <Icon name={props.icon} /> : null}
					<AppText variant={TEXT_VARIANT.TITLE}>{props.title}</AppText>
				</View>
				{props.aside}
			</View>
		) : null}
		{props.children}
	</View>
);

const styles = StyleSheet.create({
	card: {
		backgroundColor: COLOR.SANDSTONE_LIGHT,
		borderRadius: RADIUS.LG,
		padding: SPACE.LG,
		gap: SPACE.MD,
	},
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: SPACE.SM,
		flexWrap: "wrap",
	},
	titleRow: { flexDirection: "row", alignItems: "center", gap: SPACE.SM, flexShrink: 1 },
});
