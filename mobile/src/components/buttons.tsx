import type { FC, ReactElement } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { match, P } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Icon, type TIconName } from "@/components/icon";
import { BORDER, COLOR, RADIUS, SPACE, TOUCH } from "@/theme/tokens";

export type TButtonProps = {
	label: string;
	onPress: () => void;
	icon?: TIconName;
	disabled?: boolean;
	busy?: boolean;
	compact?: boolean;
	testID?: string;
};

type TAdornmentProps = { busy?: boolean; icon?: TIconName };

const Adornment: FC<TAdornmentProps> = (props): ReactElement | null =>
	match(props)
		.with({ busy: true }, () => <ActivityIndicator color={COLOR.BASALT} />)
		.with({ icon: P.string }, (value) => <Icon name={value.icon} />)
		.otherwise(() => null);

export const PrimaryButton: FC<TButtonProps> = (props): ReactElement => {
	const inactive = props.disabled === true || props.busy === true;
	return (
		<Pressable
			testID={props.testID}
			accessibilityRole="button"
			accessibilityState={{ disabled: inactive, busy: props.busy === true }}
			disabled={inactive}
			onPress={props.onPress}
			style={({ pressed }) => [styles.primary, inactive && styles.inactive, pressed && styles.pressed]}
		>
			<View style={styles.row}>
				<Adornment busy={props.busy} icon={props.icon} />
				<AppText variant={TEXT_VARIANT.TITLE} color={inactive ? COLOR.BASALT_MUTED : COLOR.BASALT}>
					{props.label}
				</AppText>
			</View>
		</Pressable>
	);
};

export const SecondaryButton: FC<TButtonProps> = (props): ReactElement => (
	<Pressable
		testID={props.testID}
		accessibilityRole="button"
		accessibilityState={{ disabled: props.disabled === true }}
		disabled={props.disabled}
		onPress={props.onPress}
		style={({ pressed }) => [
			styles.secondary,
			props.compact && styles.compact,
			props.disabled && styles.inactive,
			pressed && styles.pressed,
		]}
	>
		<View style={styles.row}>
			<Adornment busy={props.busy} icon={props.icon} />
			<AppText variant={TEXT_VARIANT.LABEL} bold>
				{props.label}
			</AppText>
		</View>
	</Pressable>
);

const styles = StyleSheet.create({
	primary: {
		minHeight: TOUCH.PRIMARY,
		borderRadius: RADIUS.MD,
		backgroundColor: COLOR.SIGNAL_LIME,
		borderWidth: BORDER.STRONG,
		borderColor: COLOR.BASALT,
		justifyContent: "center",
		paddingHorizontal: SPACE.XL,
	},
	secondary: {
		minHeight: TOUCH.MIN,
		borderRadius: RADIUS.MD,
		backgroundColor: COLOR.CHALK,
		borderWidth: BORDER.STRONG,
		borderColor: COLOR.BASALT,
		justifyContent: "center",
		paddingHorizontal: SPACE.LG,
	},
	compact: { alignSelf: "flex-start" },
	row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACE.SM },
	inactive: { backgroundColor: COLOR.SANDSTONE, borderColor: COLOR.BASALT_MUTED },
	pressed: { opacity: 0.85 },
});
