import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { CHIP_TONE, Chip } from "@/components/chip";
import { KeyValue } from "@/components/key-value";
import type { TLabComparison } from "@/lib/api/types";
import { formatConcentration, formatDate, formatSigned, formatWithUnit, joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { labelFor, ROCK_CLASS_LABEL } from "@/messages/labels/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TLabCardProps = { lab: TLabComparison };

export const LabCard: FC<TLabCardProps> = (props): ReactElement => {
	const lab = props.lab;
	return (
		<Card title={RESULT_MESSAGE.LAB_TITLE} icon="flask-outline" testID="lab-card">
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{joinParts([lab.lab_name, lab.lab_batch, formatDate(lab.reported_at)], COMMON_MESSAGE.SEPARATOR)}
			</AppText>
			{lab.coal ? (
				<View style={styles.block}>
					<KeyValue
						label={RESULT_MESSAGE.LAB_GAR}
						value={formatWithUnit(lab.coal.lab_gar_kcal_per_kg, COMMON_MESSAGE.KCAL_PER_KG)}
					/>
					<KeyValue
						label={RESULT_MESSAGE.RESIDUAL}
						value={`${formatSigned(lab.coal.residual_kcal_per_kg)} ${COMMON_MESSAGE.KCAL_PER_KG}`}
					/>
					<Chip
						tone={lab.coal.inside_interval ? CHIP_TONE.OUTLINE : CHIP_TONE.DANGER}
						icon={lab.coal.inside_interval ? "check" : "alert-circle-outline"}
						label={lab.coal.inside_interval ? RESULT_MESSAGE.INSIDE : RESULT_MESSAGE.OUTSIDE}
					/>
				</View>
			) : null}
			{lab.lithology ? (
				<View style={styles.block}>
					<KeyValue label={RESULT_MESSAGE.LITHOLOGY} value={labelFor(ROCK_CLASS_LABEL, lab.lithology)} />
					<Chip
						tone={lab.lithology_in_set ? CHIP_TONE.OUTLINE : CHIP_TONE.DANGER}
						icon={lab.lithology_in_set ? "check" : "alert-circle-outline"}
						label={lab.lithology_in_set ? RESULT_MESSAGE.IN_SET : RESULT_MESSAGE.NOT_IN_SET}
					/>
				</View>
			) : null}
			{A.map(lab.minerals, (mineral) => (
				<KeyValue
					key={mineral.element}
					label={`${mineral.element}${COMMON_MESSAGE.LIST_SEPARATOR}${mineral.method}`}
					value={joinParts(
						[
							formatConcentration(mineral.assay_ppm),
							mineral.pxrf_max_ppm === null
								? null
								: `${RESULT_MESSAGE.PXRF} ${formatConcentration(mineral.pxrf_max_ppm)}`,
						],
						COMMON_MESSAGE.SEPARATOR,
					)}
				/>
			))}
		</Card>
	);
};

const styles = StyleSheet.create({ block: { gap: SPACE.XS } });
