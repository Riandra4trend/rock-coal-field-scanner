import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { CHIP_TONE, Chip } from "@/components/chip";
import { Icon } from "@/components/icon";
import { KeyValue } from "@/components/key-value";
import type { TReconciliation } from "@/lib/api/lab-types";
import { fillTemplate, formatDate, formatNumber, formatPercent, formatSigned, joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { LAB_MESSAGE } from "@/messages/lab/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TLabDetailsProps = { report: TReconciliation };

const LATEST_ROWS = 8;

export const CalibrationList: FC<TLabDetailsProps> = (props): ReactElement => {
	const versions = A.reverse(props.report.calibrations);
	return (
		<Card title={LAB_MESSAGE.CALIBRATIONS_TITLE} icon="tune-variant" testID="calibration-list">
			{A.mapWithIndex(versions, (index, version) => (
				<View key={version.version} style={styles.version}>
					<View style={styles.versionTitle}>
						<AppText variant={TEXT_VARIANT.TITLE}>
							{fillTemplate(LAB_MESSAGE.VERSION, { version: version.version })}
						</AppText>
						<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
							{formatDate(version.fitted_at)}
						</AppText>
						{index === 0 ? <Chip tone={CHIP_TONE.DARK} label={LAB_MESSAGE.CURRENT} /> : null}
					</View>
					<AppText variant={TEXT_VARIANT.CAPTION}>
						{fillTemplate(LAB_MESSAGE.CALIBRATION_ROW, {
							pairs: version.pairs,
							rmse: formatNumber(version.rmse),
						})}
					</AppText>
					{version.holdout.interval_coverage !== null ? (
						<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
							{fillTemplate(LAB_MESSAGE.HOLDOUT, {
								coverage: formatPercent(version.holdout.interval_coverage),
								rmse: formatNumber(version.holdout.rmse),
							})}
						</AppText>
					) : null}
				</View>
			))}
		</Card>
	);
};

export const BiasCard: FC<TLabDetailsProps> = (props): ReactElement => {
	const bias = props.report.field_bias;
	const rock = props.report.rock;
	return (
		<Card title={LAB_MESSAGE.FIELD_BIAS_TITLE} icon="scale-balance" testID="bias-card">
			<KeyValue
				label={LAB_MESSAGE.MOISTURE_BIAS}
				value={fillTemplate(LAB_MESSAGE.BIAS_VALUE, { value: formatSigned(bias.total_moisture, 2) })}
			/>
			<KeyValue
				label={LAB_MESSAGE.ASH_BIAS}
				value={fillTemplate(LAB_MESSAGE.BIAS_VALUE, { value: formatSigned(bias.ash_dry, 2) })}
			/>
			<AppText variant={TEXT_VARIANT.LABEL} bold>
				{LAB_MESSAGE.ROCK_TITLE}
			</AppText>
			<AppText variant={TEXT_VARIANT.CAPTION}>
				{fillTemplate(LAB_MESSAGE.ROCK_BODY, { inSet: rock.in_set, samples: rock.samples })}
			</AppText>
		</Card>
	);
};

export const ResidualTable: FC<TLabDetailsProps> = (props): ReactElement => (
	<Card title={LAB_MESSAGE.RESIDUALS_TITLE} icon="table" testID="residual-table">
		{A.map(A.take(A.reverse(props.report.residuals), LATEST_ROWS), (row) => (
			<View key={row.sample_id} style={styles.row}>
				<View style={styles.rowMain}>
					<AppText variant={TEXT_VARIANT.LABEL} bold>
						{row.sample_id}
					</AppText>
					<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
						{joinParts([row.lab_batch, row.pit_block], COMMON_MESSAGE.SEPARATOR)}
					</AppText>
				</View>
				<AppText variant={TEXT_VARIANT.CAPTION}>
					{fillTemplate(LAB_MESSAGE.ESTIMATE_VS_LAB, {
						estimate: formatNumber(row.estimate),
						lab: formatNumber(row.lab_gar),
					})}
				</AppText>
				<View style={styles.residual}>
					{row.inside ? null : <Icon name="alert-circle-outline" size={18} color={COLOR.ALERT_RED} />}
					<AppText variant={TEXT_VARIANT.LABEL} bold>
						{formatSigned(row.residual)}
					</AppText>
				</View>
			</View>
		))}
	</Card>
);

const styles = StyleSheet.create({
	version: { gap: 2, paddingVertical: SPACE.XS, borderBottomWidth: 1, borderBottomColor: COLOR.SANDSTONE },
	versionTitle: { flexDirection: "row", alignItems: "center", gap: SPACE.SM, flexWrap: "wrap" },
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: SPACE.MD,
		paddingVertical: SPACE.XS,
		borderBottomWidth: 1,
		borderBottomColor: COLOR.SANDSTONE,
	},
	rowMain: { flex: 1 },
	residual: {
		flexDirection: "row",
		alignItems: "center",
		gap: SPACE.XS,
		minWidth: 64,
		justifyContent: "flex-end",
	},
});
