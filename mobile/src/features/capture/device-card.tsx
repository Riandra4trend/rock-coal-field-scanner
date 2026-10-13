import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { CALLOUT_TONE, Callout } from "@/components/callout";
import { Card } from "@/components/card";
import { CHIP_TONE, Chip } from "@/components/chip";
import { DEVICE_STATUS, type TDeviceScreeningState } from "@/features/capture/use-device-screening";
import { fillTemplate, formatPercent } from "@/lib/format";
import type { TDeviceScreening } from "@/lib/vision/types";
import { CAPTURE_MESSAGE } from "@/messages/capture/message";
import { labelFor, ROCK_CLASS_LABEL } from "@/messages/labels/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TDeviceSetProps = { result: TDeviceScreening };

export const DeviceSet: FC<TDeviceSetProps> = (props): ReactElement => (
	<View style={styles.block} testID="device-set">
		<View style={styles.chips}>
			{A.map(props.result.predictionSet, (key) => (
				<Chip
					key={key}
					tone={CHIP_TONE.OUTLINE}
					icon="layers-triple-outline"
					label={labelFor(ROCK_CLASS_LABEL, key)}
				/>
			))}
		</View>
		{props.result.noClassPassed ? (
			<Callout tone={CALLOUT_TONE.INFO} text={CAPTURE_MESSAGE.DEVICE_NO_CLASS} small />
		) : null}
		{props.result.unfamiliar ? (
			<Callout tone={CALLOUT_TONE.DANGER} text={CAPTURE_MESSAGE.DEVICE_UNFAMILIAR} small />
		) : null}
		<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
			{fillTemplate(CAPTURE_MESSAGE.DEVICE_NOTE, {
				version: props.result.modelVersion,
				coverage: formatPercent(props.result.targetCoverage),
			})}
		</AppText>
	</View>
);

export type TDeviceCardProps = { device: TDeviceScreeningState };

export const DeviceCard: FC<TDeviceCardProps> = (props): ReactElement | null =>
	match(props.device)
		.with({ status: DEVICE_STATUS.IDLE }, () => null)
		.with({ status: DEVICE_STATUS.RUNNING }, () => (
			<Card title={CAPTURE_MESSAGE.DEVICE_TITLE} icon="cellphone-check">
				<View style={styles.running}>
					<ActivityIndicator color={COLOR.BASALT} />
					<AppText color={COLOR.BASALT_MUTED}>{CAPTURE_MESSAGE.DEVICE_RUNNING}</AppText>
				</View>
			</Card>
		))
		.with({ status: DEVICE_STATUS.READY }, (state) =>
			state.result ? (
				<Card title={CAPTURE_MESSAGE.DEVICE_TITLE} icon="cellphone-check" testID="device-card">
					<DeviceSet result={state.result} />
				</Card>
			) : null,
		)
		.with({ status: DEVICE_STATUS.UNAVAILABLE }, () => (
			<Card title={CAPTURE_MESSAGE.DEVICE_TITLE} icon="cellphone-off">
				<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
					{CAPTURE_MESSAGE.DEVICE_UNAVAILABLE}
				</AppText>
			</Card>
		))
		.exhaustive();

const styles = StyleSheet.create({
	block: { gap: SPACE.SM },
	chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.XS },
	running: { flexDirection: "row", alignItems: "center", gap: SPACE.SM },
});
