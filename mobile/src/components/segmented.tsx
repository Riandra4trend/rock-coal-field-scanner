import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { BORDER, COLOR, RADIUS, SPACE, TOUCH } from "@/theme/tokens";

export type TSegment = { key: string; label: string };

export type TSegmentedProps = {
	label?: string;
	segments: readonly TSegment[];
	selected: string;
	onSelect: (key: string) => void;
	minSegmentWidth?: number;
	testID?: string;
};

const DEFAULT_SEGMENT_WIDTH = 96;

export const Segmented: FC<TSegmentedProps> = (props): ReactElement => (
	<View style={styles.wrapper}>
		{props.label ? (
			<AppText variant={TEXT_VARIANT.LABEL} bold>
				{props.label}
			</AppText>
		) : null}
		<View style={styles.row} accessibilityRole="radiogroup" testID={props.testID}>
			{A.map(props.segments, (segment) => {
				const active = segment.key === props.selected;
				return (
					<Pressable
						key={segment.key}
						accessibilityRole="radio"
						accessibilityState={{ selected: active }}
						onPress={(): void => props.onSelect(segment.key)}
						style={[
							styles.segment,
							{ minWidth: props.minSegmentWidth ?? DEFAULT_SEGMENT_WIDTH },
							active ? styles.active : null,
						]}
					>
						<AppText
							variant={TEXT_VARIANT.LABEL}
							bold
							color={active ? COLOR.CHALK : COLOR.BASALT}
							align="center"
						>
							{segment.label}
						</AppText>
					</Pressable>
				);
			})}
		</View>
	</View>
);

const styles = StyleSheet.create({
	wrapper: { gap: SPACE.XS },
	row: { flexDirection: "row", gap: SPACE.SM, flexWrap: "wrap" },
	segment: {
		minHeight: TOUCH.MIN,
		flexGrow: 1,
		flexBasis: 0,
		justifyContent: "center",
		paddingHorizontal: SPACE.MD,
		borderRadius: RADIUS.MD,
		borderWidth: BORDER.THIN,
		borderColor: COLOR.BASALT,
		backgroundColor: COLOR.SANDSTONE,
	},
	active: { backgroundColor: COLOR.BASALT },
});
