import type { FC, ReactElement } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { SecondaryButton } from "@/components/buttons";
import { CALLOUT_TONE, Callout } from "@/components/callout";
import { Card } from "@/components/card";
import { CHIP_TONE, Chip } from "@/components/chip";
import { LOCATION_STATUS, type TLocationState } from "@/features/capture/use-location";
import { fillTemplate, formatCoordinate, formatNumber } from "@/lib/format";
import { CAPTURE_MESSAGE } from "@/messages/capture/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TLocationCardProps = { location: TLocationState; onRefresh: () => void };

const Status: FC<TLocationCardProps> = (props): ReactElement =>
	match(props.location)
		.with({ status: LOCATION_STATUS.READY }, (state) => (
			<View style={styles.ready}>
				<AppText variant={TEXT_VARIANT.TITLE} testID="gps-position">
					{state.point
						? formatCoordinate(state.point.latitude, state.point.longitude)
						: CAPTURE_MESSAGE.LOCATION_UNAVAILABLE}
				</AppText>
				{state.point?.accuracy_m ? (
					<Chip
						tone={CHIP_TONE.OUTLINE}
						icon="crosshairs-gps"
						label={fillTemplate(CAPTURE_MESSAGE.LOCATION_ACCURACY, {
							metres: formatNumber(state.point.accuracy_m),
						})}
					/>
				) : null}
			</View>
		))
		.with({ status: LOCATION_STATUS.WAITING }, () => (
			<View style={styles.waiting}>
				<ActivityIndicator color={COLOR.BASALT} />
				<AppText color={COLOR.BASALT_MUTED}>{CAPTURE_MESSAGE.LOCATION_WAITING}</AppText>
			</View>
		))
		.with({ status: LOCATION_STATUS.DENIED }, () => (
			<Callout tone={CALLOUT_TONE.DANGER} icon="crosshairs-off" text={CAPTURE_MESSAGE.LOCATION_DENIED} />
		))
		.with({ status: LOCATION_STATUS.UNAVAILABLE }, () => (
			<Callout
				tone={CALLOUT_TONE.DANGER}
				icon="crosshairs-question"
				text={CAPTURE_MESSAGE.LOCATION_UNAVAILABLE}
			/>
		))
		.exhaustive();

export const LocationCard: FC<TLocationCardProps> = (props): ReactElement => (
	<Card title={CAPTURE_MESSAGE.LOCATION_LABEL} icon="map-marker-outline">
		<Status location={props.location} onRefresh={props.onRefresh} />
		<SecondaryButton
			label={CAPTURE_MESSAGE.LOCATION_REFRESH}
			icon="crosshairs-gps"
			onPress={props.onRefresh}
		/>
	</Card>
);

const styles = StyleSheet.create({
	ready: { gap: SPACE.SM },
	waiting: { flexDirection: "row", alignItems: "center", gap: SPACE.SM },
});
