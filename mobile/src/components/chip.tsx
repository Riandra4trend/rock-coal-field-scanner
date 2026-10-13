import type { FC, ReactElement } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Icon, type TIconName } from "@/components/icon";
import { BORDER, COLOR, RADIUS, SPACE, type TColor } from "@/theme/tokens";

export const CHIP_TONE = {
	NEUTRAL: "neutral",
	MINERAL: "mineral",
	DANGER: "danger",
	DARK: "dark",
	OUTLINE: "outline",
} as const;
export type TChipTone = (typeof CHIP_TONE)[keyof typeof CHIP_TONE];

export type TChipProps = { label: string; tone: TChipTone; icon?: TIconName; testID?: string };

const toneStyle = (tone: TChipTone): { box: ViewStyle; text: TColor } =>
	match(tone)
		.with(CHIP_TONE.NEUTRAL, () => ({ box: { backgroundColor: COLOR.SANDSTONE }, text: COLOR.BASALT }))
		.with(CHIP_TONE.MINERAL, () => ({ box: { backgroundColor: COLOR.ORE_GOLD }, text: COLOR.BASALT }))
		.with(CHIP_TONE.DANGER, () => ({
			box: { backgroundColor: COLOR.CHALK, borderWidth: BORDER.STRONG, borderColor: COLOR.ALERT_RED },
			text: COLOR.ALERT_RED,
		}))
		.with(CHIP_TONE.DARK, () => ({ box: { backgroundColor: COLOR.COAL }, text: COLOR.CHALK }))
		.with(CHIP_TONE.OUTLINE, () => ({
			box: { backgroundColor: COLOR.CHALK, borderWidth: BORDER.THIN, borderColor: COLOR.BASALT },
			text: COLOR.BASALT,
		}))
		.exhaustive();

export const Chip: FC<TChipProps> = (props): ReactElement => {
	const look = toneStyle(props.tone);
	return (
		<View style={[styles.chip, look.box]} testID={props.testID}>
			{props.icon ? <Icon name={props.icon} size={16} color={look.text} /> : null}
			<AppText variant={TEXT_VARIANT.CAPTION} bold color={look.text} numberOfLines={1}>
				{props.label}
			</AppText>
		</View>
	);
};

const styles = StyleSheet.create({
	chip: {
		flexDirection: "row",
		alignItems: "center",
		alignSelf: "flex-start",
		gap: SPACE.XS,
		paddingHorizontal: SPACE.SM,
		paddingVertical: 3,
		borderRadius: RADIUS.PILL,
	},
});
