import type { FC, ReactElement, ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { useLayout } from "@/hooks/use-layout";
import { COLOR, LAYOUT, SPACE } from "@/theme/tokens";

export type TScreenProps = {
	title: string;
	subtitle?: string;
	header?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	testID?: string;
};

type TFooterProps = { action: ReactNode };

const Footer: FC<TFooterProps> = (props): ReactElement => {
	const layout = useLayout();
	return (
		<View style={styles.footer}>
			<View style={styles.footerColumn}>
				<View style={layout.wide ? styles.actionWide : null}>{props.action}</View>
			</View>
		</View>
	);
};

export const Screen: FC<TScreenProps> = (props): ReactElement => (
	<View style={styles.root} testID={props.testID}>
		<ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
			<View style={styles.column}>
				{props.header}
				<View style={styles.heading} testID="screen-heading">
					<AppText variant={TEXT_VARIANT.HEADLINE}>{props.title}</AppText>
					{props.subtitle ? <AppText color={COLOR.BASALT_MUTED}>{props.subtitle}</AppText> : null}
				</View>
				{props.children}
			</View>
		</ScrollView>
		{props.action ? <Footer action={props.action} /> : null}
	</View>
);

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: COLOR.CHALK },
	scroll: { paddingHorizontal: LAYOUT.GUTTER, paddingTop: SPACE.LG, paddingBottom: SPACE.XXL },
	column: { width: "100%", maxWidth: LAYOUT.MAX_WIDTH, alignSelf: "center", gap: SPACE.LG },
	heading: { gap: SPACE.XS },
	footer: {
		borderTopWidth: 1,
		borderTopColor: COLOR.SANDSTONE,
		backgroundColor: COLOR.CHALK,
		paddingHorizontal: LAYOUT.GUTTER,
		paddingVertical: SPACE.MD,
	},
	footerColumn: { width: "100%", maxWidth: LAYOUT.MAX_WIDTH, alignSelf: "center", gap: SPACE.SM },
	actionWide: { alignSelf: "flex-end", width: LAYOUT.ACTION_WIDTH, maxWidth: "100%" },
});
