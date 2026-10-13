import type { FC, ReactElement } from "react";
import { type KeyboardTypeOptions, StyleSheet, TextInput, View } from "react-native";
import { match, P } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { CALLOUT_TONE, Callout } from "@/components/callout";
import { useFocus } from "@/hooks/use-focus";
import { BORDER, COLOR, FONT, RADIUS, SPACE, TOUCH, TYPE } from "@/theme/tokens";

export type TTextFieldProps = {
	label: string;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	hint?: string;
	error?: string | null;
	unit?: string;
	keyboardType?: KeyboardTypeOptions;
	multiline?: boolean;
	autoCapitalize?: "none" | "characters" | "words" | "sentences";
	testID?: string;
};

type TFieldNoteProps = { error: string | null; hint: string | null };

export const FieldNote: FC<TFieldNoteProps> = (props): ReactElement | null =>
	match(props)
		.with({ error: P.string }, (value) => <Callout tone={CALLOUT_TONE.DANGER} text={value.error} small />)
		.with({ hint: P.string }, (value) => (
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{value.hint}
			</AppText>
		))
		.otherwise(() => null);

const FieldBox: FC<TTextFieldProps> = (props): ReactElement => {
	const focus = useFocus();
	return (
		<View
			style={[styles.box, focus.focused ? styles.boxFocused : null, props.error ? styles.boxError : null]}
		>
			<TextInput
				testID={props.testID}
				accessibilityLabel={props.label}
				value={props.value}
				onChangeText={props.onChange}
				onFocus={focus.onFocus}
				onBlur={focus.onBlur}
				placeholder={props.placeholder}
				placeholderTextColor={COLOR.BASALT_MUTED}
				keyboardType={props.keyboardType}
				autoCapitalize={props.autoCapitalize ?? "none"}
				autoCorrect={false}
				multiline={props.multiline}
				style={[styles.input, props.multiline ? styles.multiline : null]}
			/>
			{props.unit ? (
				<AppText variant={TEXT_VARIANT.LABEL} color={COLOR.BASALT_MUTED}>
					{props.unit}
				</AppText>
			) : null}
		</View>
	);
};

export const TextField: FC<TTextFieldProps> = (props): ReactElement => (
	<View style={styles.field}>
		<AppText variant={TEXT_VARIANT.LABEL} bold>
			{props.label}
		</AppText>
		<FieldBox {...props} />
		<FieldNote error={props.error ?? null} hint={props.hint ?? null} />
	</View>
);

const styles = StyleSheet.create({
	field: { gap: SPACE.XS },
	box: {
		minHeight: TOUCH.MIN,
		flexDirection: "row",
		alignItems: "center",
		gap: SPACE.SM,
		paddingHorizontal: SPACE.MD,
		backgroundColor: COLOR.SANDSTONE,
		borderRadius: RADIUS.MD,
		borderWidth: BORDER.THIN,
		borderColor: COLOR.BASALT,
	},
	boxFocused: { borderWidth: BORDER.STRONG, paddingHorizontal: SPACE.MD - BORDER.THIN },
	boxError: {
		borderWidth: BORDER.STRONG,
		borderColor: COLOR.ALERT_RED,
		paddingHorizontal: SPACE.MD - BORDER.THIN,
	},
	input: {
		flex: 1,
		minWidth: 0,
		minHeight: TOUCH.MIN,
		fontFamily: FONT.BOLD,
		color: COLOR.BASALT,
		outlineStyle: "solid",
		outlineWidth: 0,
		...TYPE.BODY,
	},
	multiline: { minHeight: 88, paddingVertical: SPACE.SM, textAlignVertical: "top" },
});
