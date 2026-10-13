import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { CHIP_TONE, Chip } from "@/components/chip";
import type { TReconciliation } from "@/lib/api/lab-types";
import { fillTemplate, formatPercent, formatSigned, formatWithUnit } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { DRIFT_LABEL, LAB_MESSAGE } from "@/messages/lab/message";
import { DRIFT_STATUS, type TDriftStatus } from "@/shared/domain";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TLabSummaryProps = { report: TReconciliation };

type TTile = { label: string; value: string; detail: string | null };

const tiles = (report: TReconciliation): TTile[] => [
	{ label: LAB_MESSAGE.PAIRS, value: String(report.pairs), detail: null },
	{
		label: LAB_MESSAGE.COVERAGE,
		value: formatPercent(report.interval_coverage),
		detail: fillTemplate(LAB_MESSAGE.TARGET, { level: formatPercent(report.level) }),
	},
	{ label: LAB_MESSAGE.RMSE, value: formatWithUnit(report.rmse, COMMON_MESSAGE.KCAL_PER_KG), detail: null },
	{
		label: LAB_MESSAGE.MEAN_RESIDUAL,
		value: `${formatSigned(report.mean_residual)} ${COMMON_MESSAGE.KCAL_PER_KG}`,
		detail: null,
	},
];

export const SummaryTiles: FC<TLabSummaryProps> = (props): ReactElement => (
	<View style={styles.tiles}>
		{A.map(tiles(props.report), (tile) => (
			<View key={tile.label} style={styles.tile}>
				<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
					{tile.label}
				</AppText>
				<AppText variant={TEXT_VARIANT.VALUE}>{tile.value}</AppText>
				{tile.detail ? (
					<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
						{tile.detail}
					</AppText>
				) : null}
			</View>
		))}
	</View>
);

const driftChip = (status: TDriftStatus): ReactElement =>
	match(status)
		.with(DRIFT_STATUS.DRIFT, () => (
			<Chip tone={CHIP_TONE.DANGER} icon="alert-circle-outline" label={DRIFT_LABEL.drift} />
		))
		.with(DRIFT_STATUS.OK, () => <Chip tone={CHIP_TONE.OUTLINE} icon="check" label={DRIFT_LABEL.ok} />)
		.with(DRIFT_STATUS.INSUFFICIENT, () => <Chip tone={CHIP_TONE.NEUTRAL} label={DRIFT_LABEL.insufficient} />)
		.exhaustive();

export const DriftCard: FC<TLabSummaryProps> = (props): ReactElement => (
	<Card
		title={LAB_MESSAGE.DRIFT_TITLE}
		icon="chart-bell-curve"
		aside={driftChip(props.report.drift.status)}
		testID="drift-card"
	>
		<AppText bold>{props.report.drift.message}</AppText>
		<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
			{fillTemplate(LAB_MESSAGE.DRIFT_WINDOW, { count: props.report.drift.count })}
		</AppText>
	</Card>
);

const styles = StyleSheet.create({
	tiles: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.MD },
	tile: {
		flexGrow: 1,
		flexBasis: 150,
		gap: 2,
		padding: SPACE.MD,
		borderRadius: RADIUS.LG,
		backgroundColor: COLOR.SANDSTONE_LIGHT,
	},
});
