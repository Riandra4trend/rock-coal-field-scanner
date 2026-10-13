import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { CHIP_TONE, Chip } from "@/components/chip";
import { KeyValue } from "@/components/key-value";
import type { TCoalRank } from "@/lib/api/types";
import { formatInterval, formatNumber } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { BED_MOISTURE_LABEL, labelFor, RANK_LABEL } from "@/messages/labels/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TRankCardProps = { rank: TCoalRank };

export const RankCard: FC<TRankCardProps> = (props): ReactElement => {
	const rank = props.rank;
	return (
		<Card title={RESULT_MESSAGE.RANK_TITLE} icon="stairs" testID="rank-card">
			<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.BASALT_MUTED}>
				{RESULT_MESSAGE.RANK_AT_ESTIMATE}
			</AppText>
			<AppText variant={TEXT_VARIANT.TITLE}>
				{A.join(
					A.map(rank.at_estimate, (key) => labelFor(RANK_LABEL, key)),
					COMMON_MESSAGE.SET_SEPARATOR,
				)}
			</AppText>
			<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.BASALT_MUTED}>
				{RESULT_MESSAGE.RANK_CANDIDATES}
			</AppText>
			<View style={styles.chips}>
				{A.map(rank.candidates, (key) => (
					<Chip key={key} tone={CHIP_TONE.OUTLINE} label={labelFor(RANK_LABEL, key)} />
				))}
			</View>
			<View>
				<KeyValue
					label={RESULT_MESSAGE.FIXED_CARBON_DMMF}
					value={`${formatNumber(rank.fixed_carbon_dmmf, 1)}%`}
				/>
				<KeyValue
					label={RESULT_MESSAGE.BTU_MMMF}
					value={
						rank.moist_mmf_btu_per_lb
							? `${formatInterval(rank.moist_mmf_btu_per_lb)} ${COMMON_MESSAGE.BTU_PER_LB}`
							: COMMON_MESSAGE.NOT_SET
					}
				/>
				<KeyValue
					label={RESULT_MESSAGE.BED_MOISTURE}
					value={`${formatNumber(rank.bed_moisture, 1)}%, ${labelFor(BED_MOISTURE_LABEL, rank.bed_moisture_source)}`}
				/>
			</View>
		</Card>
	);
};

const styles = StyleSheet.create({ chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.XS } });
