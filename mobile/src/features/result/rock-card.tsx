import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { CALLOUT_TONE, Callout } from "@/components/callout";
import { Card } from "@/components/card";
import type { TRockScreening } from "@/lib/api/types";
import { fillTemplate, formatPercent } from "@/lib/format";
import { labelFor, ROCK_CLASS_LABEL } from "@/messages/labels/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { BORDER, COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TRockCardProps = { rock: TRockScreening };

const SCORES_SHOWN = 4;

export const RockCard: FC<TRockCardProps> = (props): ReactElement => {
	const rock = props.rock;
	const coverage = formatPercent(rock.target_coverage);
	return (
		<Card title={RESULT_MESSAGE.ROCK_TITLE} icon="layers-triple-outline" testID="rock-card">
			<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.BASALT_MUTED}>
				{fillTemplate(RESULT_MESSAGE.PREDICTION_SET, { coverage })}
			</AppText>
			<View style={styles.set}>
				{A.map(rock.prediction_set, (key) => (
					<View key={key} style={styles.member} testID={`set-${key}`}>
						<AppText variant={TEXT_VARIANT.TITLE}>{labelFor(ROCK_CLASS_LABEL, key)}</AppText>
					</View>
				))}
			</View>
			{rock.no_class_passed ? (
				<Callout tone={CALLOUT_TONE.INFO} text={RESULT_MESSAGE.NO_CLASS_PASSED} testID="no-class-passed" />
			) : null}
			{rock.unfamiliar_photo ? (
				<Callout tone={CALLOUT_TONE.DANGER} text={RESULT_MESSAGE.UNFAMILIAR} testID="unfamiliar-photo" />
			) : null}
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{fillTemplate(RESULT_MESSAGE.SET_EXPLAINER, { coverage })}
			</AppText>
			{A.map(rock.quality_hints, (hint) => (
				<Callout key={hint} tone={CALLOUT_TONE.DANGER} icon="camera-off-outline" text={hint} small />
			))}
			<AppText variant={TEXT_VARIANT.LABEL} bold>
				{RESULT_MESSAGE.SCORES}
			</AppText>
			{A.map(A.take(rock.scores, SCORES_SHOWN), (score) => (
				<View key={score.rock_class} style={styles.scoreRow}>
					<View style={styles.scoreLabel}>
						<AppText variant={TEXT_VARIANT.CAPTION}>{labelFor(ROCK_CLASS_LABEL, score.rock_class)}</AppText>
						<AppText variant={TEXT_VARIANT.CAPTION} bold>
							{formatPercent(score.probability)}
						</AppText>
					</View>
					<View style={styles.track}>
						<View style={[styles.fill, { width: `${Math.max(score.probability * 100, 1)}%` }]} />
					</View>
				</View>
			))}
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{fillTemplate(RESULT_MESSAGE.MODEL_NOTE, { version: rock.model_version })}
			</AppText>
		</Card>
	);
};

const styles = StyleSheet.create({
	set: { gap: SPACE.SM },
	member: {
		backgroundColor: COLOR.CHALK,
		borderWidth: BORDER.STRONG,
		borderColor: COLOR.BASALT,
		borderRadius: RADIUS.MD,
		paddingHorizontal: SPACE.MD,
		paddingVertical: SPACE.SM,
	},
	scoreRow: { gap: 2 },
	scoreLabel: { flexDirection: "row", justifyContent: "space-between", gap: SPACE.SM },
	track: { height: 10, borderRadius: RADIUS.SM, backgroundColor: COLOR.SANDSTONE, overflow: "hidden" },
	fill: { height: "100%", backgroundColor: COLOR.BASALT },
});
