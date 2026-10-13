import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { Icon } from "@/components/icon";
import { FlagChip } from "@/components/status-chips";
import type { TElementFlag, TXrfSummary } from "@/lib/api/types";
import { fillTemplate, formatConcentration, joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TMineralCardProps = { xrf: TXrfSummary };

type TFlagRowProps = { flag: TElementFlag };

const shotsText = (flag: TElementFlag): string =>
	flag.threshold_ppm > 0
		? fillTemplate(RESULT_MESSAGE.SHOTS, {
				above: flag.readings_above,
				total: flag.readings,
				threshold: formatConcentration(flag.threshold_ppm),
			})
		: fillTemplate(RESULT_MESSAGE.SHOTS_DETECTED, { above: flag.readings_above, total: flag.readings });

const FlagRow: FC<TFlagRowProps> = (props): ReactElement => {
	const flag = props.flag;
	const detail = joinParts(
		[
			flag.max_ppm === null
				? null
				: fillTemplate(RESULT_MESSAGE.MAX, { value: formatConcentration(flag.max_ppm) }),
			flag.max_ppm === null ? null : shotsText(flag),
			flag.lod_ppm === null
				? null
				: fillTemplate(RESULT_MESSAGE.LOD, { value: formatConcentration(flag.lod_ppm) }),
		],
		COMMON_MESSAGE.SEPARATOR,
	);
	return (
		<View style={styles.flag} testID={`flag-${flag.element}`}>
			<FlagChip element={flag.element} level={flag.level} />
			<AppText variant={TEXT_VARIANT.CAPTION}>{detail}</AppText>
			{flag.note ? (
				<AppText variant={TEXT_VARIANT.CAPTION} bold>
					{flag.note}
				</AppText>
			) : null}
		</View>
	);
};

export const MineralCard: FC<TMineralCardProps> = (props): ReactElement => (
	<Card title={RESULT_MESSAGE.MINERAL_TITLE} icon="diamond-stone" testID="mineral-card">
		{A.map(props.xrf.recommendations, (advice) => (
			<View key={advice} style={styles.advice}>
				<Icon name="flask-outline" />
				<AppText bold>{advice}</AppText>
			</View>
		))}
		<View style={styles.flags}>
			{A.map(props.xrf.flags, (flag) => (
				<FlagRow key={flag.element} flag={flag} />
			))}
		</View>
		{A.map(props.xrf.caveats, (caveat) => (
			<AppText key={caveat} variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{caveat}
			</AppText>
		))}
	</Card>
);

const styles = StyleSheet.create({
	advice: {
		flexDirection: "row",
		gap: SPACE.SM,
		alignItems: "center",
		padding: SPACE.SM,
		borderRadius: RADIUS.MD,
		backgroundColor: COLOR.CHALK,
	},
	flags: { gap: SPACE.MD },
	flag: { gap: 3 },
});
