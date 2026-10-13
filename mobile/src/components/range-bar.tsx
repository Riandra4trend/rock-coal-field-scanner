import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import type { TInterval } from "@/lib/api/types";
import { BORDER, COLOR, RADIUS } from "@/theme/tokens";

export type TRangeBarProps = {
	interval: TInterval;
	scale: { min: number; max: number };
	marker?: number | null;
};

const position = (value: number, scale: { min: number; max: number }): number =>
	Math.min(100, Math.max(0, ((value - scale.min) / Math.max(scale.max - scale.min, 1)) * 100));

export const RangeBar: FC<TRangeBarProps> = (props): ReactElement => {
	const left = position(props.interval.lower, props.scale);
	const right = position(props.interval.upper, props.scale);
	const estimate = position(props.interval.estimate, props.scale);
	return (
		<View style={styles.track} accessibilityElementsHidden>
			<View style={[styles.range, { left: `${left}%`, width: `${Math.max(right - left, 1)}%` }]} />
			<View style={[styles.estimate, { left: `${estimate}%` }]} />
			{props.marker !== undefined && props.marker !== null ? (
				<View style={[styles.marker, { left: `${position(props.marker, props.scale)}%` }]} />
			) : null}
		</View>
	);
};

const styles = StyleSheet.create({
	track: {
		height: 22,
		borderRadius: RADIUS.SM,
		backgroundColor: COLOR.CHALK,
		borderWidth: BORDER.THIN,
		borderColor: COLOR.BASALT_MUTED,
		overflow: "hidden",
	},
	range: {
		position: "absolute",
		top: 0,
		bottom: 0,
		backgroundColor: COLOR.SANDSTONE,
		borderLeftWidth: BORDER.STRONG,
		borderRightWidth: BORDER.STRONG,
		borderColor: COLOR.BASALT,
	},
	estimate: {
		position: "absolute",
		top: 0,
		bottom: 0,
		width: 4,
		marginLeft: -2,
		backgroundColor: COLOR.BASALT,
	},
	marker: {
		position: "absolute",
		top: 3,
		bottom: 3,
		width: 10,
		marginLeft: -5,
		borderRadius: 5,
		backgroundColor: COLOR.CHALK,
		borderWidth: BORDER.STRONG,
		borderColor: COLOR.BASALT,
	},
});
