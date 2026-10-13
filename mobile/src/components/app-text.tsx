import type { FC, ReactElement, ReactNode } from "react";
import { StyleSheet, Text, type TextStyle } from "react-native";
import { match } from "ts-pattern";
import { COLOR, FONT, type TColor, TYPE } from "@/theme/tokens";

export const TEXT_VARIANT = {
	CAPTION: "caption",
	BODY: "body",
	LABEL: "label",
	TITLE: "title",
	HEADLINE: "headline",
	VALUE: "value",
} as const;
export type TTextVariant = (typeof TEXT_VARIANT)[keyof typeof TEXT_VARIANT];

export type TAppTextProps = {
	children: ReactNode;
	variant?: TTextVariant;
	bold?: boolean;
	color?: TColor;
	align?: TextStyle["textAlign"];
	numberOfLines?: number;
	testID?: string;
};

const sizeFor = (variant: TTextVariant): TextStyle =>
	match(variant)
		.with(TEXT_VARIANT.CAPTION, () => TYPE.CAPTION)
		.with(TEXT_VARIANT.BODY, () => TYPE.BODY)
		.with(TEXT_VARIANT.LABEL, () => TYPE.LABEL)
		.with(TEXT_VARIANT.TITLE, () => TYPE.TITLE)
		.with(TEXT_VARIANT.HEADLINE, () => TYPE.HEADLINE)
		.with(TEXT_VARIANT.VALUE, () => TYPE.VALUE)
		.exhaustive();

export const AppText: FC<TAppTextProps> = (props): ReactElement => {
	const variant = props.variant ?? TEXT_VARIANT.BODY;
	const heavy =
		props.bold ??
		(variant === TEXT_VARIANT.TITLE || variant === TEXT_VARIANT.HEADLINE || variant === TEXT_VARIANT.VALUE);
	return (
		<Text
			testID={props.testID}
			numberOfLines={props.numberOfLines}
			style={[
				styles.base,
				sizeFor(variant),
				{
					fontFamily: heavy ? FONT.BOLD : FONT.REGULAR,
					color: props.color ?? COLOR.BASALT,
					textAlign: props.align,
				},
			]}
		>
			{props.children}
		</Text>
	);
};

const styles = StyleSheet.create({
	base: { flexShrink: 1 },
});
