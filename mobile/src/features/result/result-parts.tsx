import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { PrimaryButton } from "@/components/buttons";
import { Card } from "@/components/card";
import { errorText } from "@/components/states";
import { SyncChip } from "@/components/status-chips";
import { TextField } from "@/components/text-field";
import { DeviceSet } from "@/features/capture/device-card";
import type { TSampleResult } from "@/features/result/use-sample-result";
import { fillTemplate, formatDateTime } from "@/lib/format";
import type { TQueueItem } from "@/lib/queue/types";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { SYNC_STATUS } from "@/shared/domain";
import { COLOR, SPACE } from "@/theme/tokens";

export type TResultProps = { result: TSampleResult };

export const DispatchCard: FC<TResultProps> = (props): ReactElement => (
	<Card title={RESULT_MESSAGE.SEND_TO_LAB} icon="truck-delivery-outline">
		<TextField
			label={RESULT_MESSAGE.BATCH_LABEL}
			value={props.result.batch}
			onChange={props.result.setBatch}
			placeholder={RESULT_MESSAGE.BATCH_PLACEHOLDER}
			autoCapitalize="characters"
			error={props.result.dispatchError ? errorText(props.result.dispatchError) : null}
		/>
	</Card>
);

export const DispatchAction: FC<TResultProps> = (props): ReactElement => (
	<PrimaryButton
		label={props.result.dispatching ? RESULT_MESSAGE.SENDING : RESULT_MESSAGE.SEND_TO_LAB}
		icon="truck-delivery-outline"
		busy={props.result.dispatching}
		onPress={props.result.dispatch}
		testID="send-to-lab"
	/>
);

export type TPendingProps = { item: TQueueItem };

export const PendingResult: FC<TPendingProps> = (props): ReactElement => (
	<Card
		title={
			props.item.status === SYNC_STATUS.REJECTED
				? RESULT_MESSAGE.REJECTED_TITLE
				: RESULT_MESSAGE.PENDING_TITLE
		}
		icon="cloud-upload-outline"
	>
		<SyncChip status={props.item.status} />
		<AppText>
			{props.item.lastError && props.item.status === SYNC_STATUS.REJECTED
				? errorText(props.item.lastError)
				: RESULT_MESSAGE.PENDING_BODY}
		</AppText>
		<View style={styles.meta}>
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{fillTemplate(RESULT_MESSAGE.CAPTURED, { time: formatDateTime(props.item.capturedAt) })}
			</AppText>
		</View>
		{props.item.deviceScreening ? (
			<View style={styles.meta}>
				<AppText variant={TEXT_VARIANT.LABEL} bold>
					{RESULT_MESSAGE.ON_PHONE_TITLE}
				</AppText>
				<DeviceSet result={props.item.deviceScreening} />
			</View>
		) : null}
	</Card>
);

const styles = StyleSheet.create({ meta: { gap: SPACE.XS } });
