import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { PrimaryButton } from "@/components/buttons";
import { CALLOUT_TONE, Callout } from "@/components/callout";
import { Card } from "@/components/card";
import { Screen } from "@/components/screen";
import { Segmented } from "@/components/segmented";
import { EmptyState, LoadingState } from "@/components/states";
import { SampleRowView } from "@/features/samples/sample-row";
import { type TSamplesView, useSamples } from "@/features/samples/use-samples";
import { fillTemplate, formatDateTime, joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { SAMPLES_MESSAGE } from "@/messages/samples/message";
import { SAMPLE_FILTER } from "@/shared/domain";
import { COLOR, SPACE } from "@/theme/tokens";

const FILTER_SEGMENTS = [
	{ key: SAMPLE_FILTER.ALL, label: SAMPLES_MESSAGE.FILTER_ALL },
	{ key: SAMPLE_FILTER.PENDING, label: SAMPLES_MESSAGE.FILTER_PENDING },
	{ key: SAMPLE_FILTER.FLAGGED, label: SAMPLES_MESSAGE.FILTER_FLAGGED },
	{ key: SAMPLE_FILTER.ASSAYED, label: SAMPLES_MESSAGE.FILTER_ASSAYED },
];

const FILTER_SEGMENT_WIDTH = 140;

type TPanelProps = { view: TSamplesView };

const SyncPanel: FC<TPanelProps> = (props): ReactElement => (
	<Card
		title={
			props.view.pending > 0
				? fillTemplate(SAMPLES_MESSAGE.PENDING, { count: props.view.pending })
				: SAMPLES_MESSAGE.ALL_SYNCED
		}
		icon={props.view.pending > 0 ? "cloud-upload-outline" : "cloud-check-outline"}
		testID="sync-panel"
	>
		{props.view.lastSyncAt ? (
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{fillTemplate(SAMPLES_MESSAGE.LAST_SYNC, { time: formatDateTime(props.view.lastSyncAt) })}
			</AppText>
		) : null}
		{props.view.serverError ? (
			<Callout
				tone={CALLOUT_TONE.DANGER}
				icon="cloud-off-outline"
				text={SAMPLES_MESSAGE.SERVER_UNREACHABLE}
				small
			/>
		) : null}
	</Card>
);

const SampleList: FC<TPanelProps> = (props): ReactElement =>
	match({ loading: props.view.loading, empty: props.view.rows.length === 0 })
		.with({ loading: true, empty: true }, () => <LoadingState />)
		.with({ empty: true }, () => (
			<EmptyState icon="tray-remove" title={SAMPLES_MESSAGE.EMPTY_TITLE} body={SAMPLES_MESSAGE.EMPTY_BODY} />
		))
		.otherwise(() => (
			<View style={styles.list}>
				{A.map(props.view.rows, (row) => (
					<SampleRowView key={row.key} row={row} />
				))}
			</View>
		));

export const SamplesScreen: FC = (): ReactElement => {
	const view = useSamples();
	return (
		<Screen
			title={SAMPLES_MESSAGE.TITLE}
			subtitle={SAMPLES_MESSAGE.SUBTITLE}
			testID="samples-screen"
			action={
				<PrimaryButton
					label={view.syncing ? SAMPLES_MESSAGE.SYNCING : SAMPLES_MESSAGE.SYNC_NOW}
					icon="cloud-sync-outline"
					busy={view.syncing}
					onPress={view.sync}
					testID="sync-now"
				/>
			}
		>
			<SyncPanel view={view} />
			<Segmented
				segments={FILTER_SEGMENTS}
				selected={view.filter}
				onSelect={view.setFilter}
				minSegmentWidth={FILTER_SEGMENT_WIDTH}
				testID="sample-filter"
			/>
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{joinParts(
					[
						fillTemplate(SAMPLES_MESSAGE.COUNT, { shown: view.rows.length, total: view.total }),
						COMMON_MESSAGE.SYNTHETIC_DATA,
					],
					COMMON_MESSAGE.SEPARATOR,
				)}
			</AppText>
			<SampleList view={view} />
		</Screen>
	);
};

const styles = StyleSheet.create({ list: { gap: SPACE.MD } });
