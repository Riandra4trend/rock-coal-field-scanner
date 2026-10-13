import type { FC, ReactElement } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { SecondaryButton } from "@/components/buttons";
import { Icon, type TIconName } from "@/components/icon";
import type { TApiError } from "@/lib/api/errors";
import { fillTemplate } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { ERROR_MESSAGE, ERROR_TEXT } from "@/messages/errors/message";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

export const LoadingState: FC = (): ReactElement => (
	<View style={styles.box} accessibilityRole="progressbar">
		<ActivityIndicator color={COLOR.BASALT} size="large" />
		<AppText color={COLOR.BASALT_MUTED}>{COMMON_MESSAGE.LOADING}</AppText>
	</View>
);

export type TEmptyStateProps = { icon: TIconName; title: string; body: string };

export const EmptyState: FC<TEmptyStateProps> = (props): ReactElement => (
	<View style={styles.box}>
		<Icon name={props.icon} size={36} color={COLOR.BASALT_MUTED} />
		<AppText variant={TEXT_VARIANT.TITLE} align="center">
			{props.title}
		</AppText>
		<AppText color={COLOR.BASALT_MUTED} align="center">
			{props.body}
		</AppText>
	</View>
);

export const errorText = (error: TApiError): string => ERROR_MESSAGE[error.code];

export type TErrorStateProps = { error: TApiError; onRetry: () => void };

export const ErrorState: FC<TErrorStateProps> = (props): ReactElement => (
	<View style={[styles.box, styles.error]} accessibilityRole="alert">
		<Icon name="cloud-alert" size={36} color={COLOR.ALERT_RED} />
		<AppText variant={TEXT_VARIANT.TITLE} align="center" color={COLOR.ALERT_RED}>
			{errorText(props.error)}
		</AppText>
		{props.error.requestId && props.error.status !== null ? (
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED} align="center">
				{fillTemplate(ERROR_TEXT.REFERENCE, { requestId: props.error.requestId })}
			</AppText>
		) : null}
		<SecondaryButton label={COMMON_MESSAGE.RETRY} icon="refresh" onPress={props.onRetry} />
	</View>
);

const styles = StyleSheet.create({
	box: {
		alignItems: "center",
		justifyContent: "center",
		gap: SPACE.MD,
		padding: SPACE.XL,
		borderRadius: RADIUS.LG,
		backgroundColor: COLOR.SANDSTONE_LIGHT,
	},
	error: { backgroundColor: COLOR.CHALK, borderWidth: 2, borderColor: COLOR.ALERT_RED },
});
