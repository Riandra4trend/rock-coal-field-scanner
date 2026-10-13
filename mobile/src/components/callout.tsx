import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Icon, type TIconName } from "@/components/icon";
import { BORDER, COLOR, RADIUS, SPACE, type TColor } from "@/theme/tokens";

export const CALLOUT_TONE = { DANGER: "danger", INFO: "info" } as const;
export type TCalloutTone = (typeof CALLOUT_TONE)[keyof typeof CALLOUT_TONE];

export type TCalloutProps = {
	text: string;
	tone: TCalloutTone;
	icon?: TIconName;
	small?: boolean;
	testID?: string;
};

type TLook = { color: TColor; icon: TIconName };

const lookFor = (tone: TCalloutTone): TLook =>
	match(tone)
		.with(CALLOUT_TONE.DANGER, (): TLook => ({ color: COLOR.ALERT_RED, icon: "alert-circle-outline" }))
		.with(CALLOUT_TONE.INFO, (): TLook => ({ color: COLOR.BASALT, icon: "information-outline" }))
		.exhaustive();

export const Callout: FC<TCalloutProps> = (props): ReactElement => {
	const look = lookFor(props.tone);
	return (
		<View
			style={[styles.box, { borderColor: look.color }]}
			accessibilityRole={props.tone === CALLOUT_TONE.DANGER ? "alert" : undefined}
			testID={props.testID}
		>
			<Icon name={props.icon ?? look.icon} size={props.small ? 18 : 22} color={look.color} />
			<AppText variant={props.small ? TEXT_VARIANT.CAPTION : TEXT_VARIANT.BODY} bold color={look.color}>
				{props.text}
			</AppText>
		</View>
	);
};

const styles = StyleSheet.create({
	box: {
		flexDirection: "row",
		alignItems: "flex-start",
		gap: SPACE.SM,
		padding: SPACE.SM,
		borderRadius: RADIUS.MD,
		borderWidth: BORDER.STRONG,
		backgroundColor: COLOR.CHALK,
	},
});
