import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { CHIP_TONE, Chip } from "@/components/chip";
import { FLAG_LEVEL_LABEL } from "@/messages/result/message";
import { SAMPLE_STATUS_LABEL, SYNC_STATUS_LABEL } from "@/messages/samples/message";
import {
	FLAG_LEVEL,
	SAMPLE_STATUS,
	SYNC_STATUS,
	type TFlagLevel,
	type TSampleStatus,
	type TSyncStatus,
} from "@/shared/domain";

export type TSyncChipProps = { status: TSyncStatus };

export const SyncChip: FC<TSyncChipProps> = (props): ReactElement =>
	match(props.status)
		.with(SYNC_STATUS.QUEUED, () => (
			<Chip tone={CHIP_TONE.OUTLINE} icon="clock-outline" label={SYNC_STATUS_LABEL.queued} />
		))
		.with(SYNC_STATUS.SYNCING, () => (
			<Chip tone={CHIP_TONE.NEUTRAL} icon="sync" label={SYNC_STATUS_LABEL.syncing} />
		))
		.with(SYNC_STATUS.SYNCED, () => (
			<Chip tone={CHIP_TONE.OUTLINE} icon="check" label={SYNC_STATUS_LABEL.synced} />
		))
		.with(SYNC_STATUS.WAITING, () => (
			<Chip tone={CHIP_TONE.DARK} icon="signal-off" label={SYNC_STATUS_LABEL.waiting} testID="chip-waiting" />
		))
		.with(SYNC_STATUS.REJECTED, () => (
			<Chip tone={CHIP_TONE.DANGER} icon="alert-circle-outline" label={SYNC_STATUS_LABEL.rejected} />
		))
		.exhaustive();

export type TSampleStatusChipProps = { status: TSampleStatus };

export const SampleStatusChip: FC<TSampleStatusChipProps> = (props): ReactElement =>
	match(props.status)
		.with(SAMPLE_STATUS.SCREENED, () => (
			<Chip tone={CHIP_TONE.OUTLINE} icon="magnify-scan" label={SAMPLE_STATUS_LABEL.screened} />
		))
		.with(SAMPLE_STATUS.DISPATCHED, () => (
			<Chip tone={CHIP_TONE.NEUTRAL} icon="truck-delivery-outline" label={SAMPLE_STATUS_LABEL.dispatched} />
		))
		.with(SAMPLE_STATUS.ASSAYED, () => (
			<Chip tone={CHIP_TONE.DARK} icon="flask-outline" label={SAMPLE_STATUS_LABEL.assayed} />
		))
		.exhaustive();

export type TFlagChipProps = { element: string; level: TFlagLevel };

export const FlagChip: FC<TFlagChipProps> = (props): ReactElement =>
	match(props.level)
		.with(FLAG_LEVEL.INDICATIVE, FLAG_LEVEL.STRONG, FLAG_LEVEL.BORDERLINE, (level) => (
			<Chip
				tone={CHIP_TONE.MINERAL}
				icon="diamond-stone"
				label={`${props.element} ${FLAG_LEVEL_LABEL[level]}`}
			/>
		))
		.with(FLAG_LEVEL.INCONCLUSIVE, (level) => (
			<Chip
				tone={CHIP_TONE.OUTLINE}
				icon="help-circle-outline"
				label={`${props.element} ${FLAG_LEVEL_LABEL[level]}`}
			/>
		))
		.with(FLAG_LEVEL.BACKGROUND, FLAG_LEVEL.NOT_DETECTED, (level) => (
			<Chip tone={CHIP_TONE.NEUTRAL} label={`${props.element} ${FLAG_LEVEL_LABEL[level]}`} />
		))
		.exhaustive();
