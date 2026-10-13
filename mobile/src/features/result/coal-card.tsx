import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { KeyValue } from "@/components/key-value";
import { RangeBar } from "@/components/range-bar";
import { basisRows, fieldSummary, kcalRange, scaleFor } from "@/features/result/coal-view";
import type { TCoalEstimate, TFieldProximate } from "@/lib/api/types";
import { fillTemplate, formatNumber, formatPercent } from "@/lib/format";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TCoalCardProps = { coal: TCoalEstimate; field: TFieldProximate | null; labGar: number | null };

export const CoalCard: FC<TCoalCardProps> = (props): ReactElement => {
	const coal = props.coal;
	const gar = coal.gar_kcal_per_kg;
	return (
		<Card title={RESULT_MESSAGE.COAL_TITLE} icon="fire" testID="coal-card">
			{gar ? (
				<View style={styles.headline}>
					<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.BASALT_MUTED}>
						{RESULT_MESSAGE.GAR}
					</AppText>
					<AppText variant={TEXT_VARIANT.VALUE} testID="gar-range">
						{kcalRange(gar)}
					</AppText>
					<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
						{fillTemplate(RESULT_MESSAGE.INTERVAL_LEVEL, { level: formatPercent(coal.level) })}
					</AppText>
					<RangeBar interval={gar} scale={scaleFor(gar, props.labGar)} marker={props.labGar} />
				</View>
			) : (
				<View style={styles.headline}>
					<AppText variant={TEXT_VARIANT.TITLE}>{RESULT_MESSAGE.NO_CALIBRATION}</AppText>
					<AppText color={COLOR.BASALT_MUTED}>{coal.unavailable_reason}</AppText>
				</View>
			)}
			{props.field ? (
				<View style={styles.field}>
					<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.BASALT_MUTED}>
						{RESULT_MESSAGE.FIELD_VALUES}
					</AppText>
					<AppText variant={TEXT_VARIANT.CAPTION}>{fieldSummary(props.field)}</AppText>
				</View>
			) : null}
			<View>
				{A.map(basisRows(coal), (row) => (
					<KeyValue key={row.label} label={row.label} value={row.value} />
				))}
			</View>
			{coal.calibration ? (
				<AppText variant={TEXT_VARIANT.CAPTION} bold>
					{fillTemplate(RESULT_MESSAGE.CALIBRATION, {
						version: coal.calibration.version,
						pairs: formatNumber(coal.calibration.pairs),
					})}
				</AppText>
			) : null}
			{A.map(A.drop(coal.notes, coal.calibration ? 1 : 0), (note) => (
				<AppText key={note} variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
					{note}
				</AppText>
			))}
		</Card>
	);
};

const styles = StyleSheet.create({
	headline: { gap: SPACE.XS },
	field: { gap: 2, padding: SPACE.SM, borderRadius: RADIUS.MD, backgroundColor: COLOR.CHALK },
});
