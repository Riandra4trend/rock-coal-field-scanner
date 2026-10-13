import { A } from "@mobily/ts-belt";
import { router } from "expo-router";
import type { FC, ReactElement } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { match } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { CHIP_TONE, Chip } from "@/components/chip";
import { Icon } from "@/components/icon";
import { SampleStatusChip, SyncChip } from "@/components/status-chips";
import type { TSampleRow } from "@/features/samples/sample-rows";
import { fillTemplate, formatDateTime, formatInterval, joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { labelFor, ROCK_CLASS_LABEL } from "@/messages/labels/message";
import { SAMPLES_MESSAGE } from "@/messages/samples/message";
import { sampleRoute } from "@/shared/config";
import { SYNC_STATUS } from "@/shared/domain";
import { COLOR, RADIUS, SPACE, TOUCH } from "@/theme/tokens";

export type TSampleRowProps = { row: TSampleRow };

const classLabels = (keys: readonly string[]): string =>
	joinParts(
		A.map(keys, (key) => labelFor(ROCK_CLASS_LABEL, key)),
		COMMON_MESSAGE.SET_SEPARATOR,
	);

const classSummary = (row: TSampleRow): string =>
	match(row)
		.when(
			(value) => value.predictionSet.length > 0,
			(value) => classLabels(value.predictionSet),
		)
		.when(
			(value) => value.deviceSet.length > 0,
			(value) => fillTemplate(SAMPLES_MESSAGE.ON_PHONE, { classes: classLabels(value.deviceSet) }),
		)
		.otherwise(() => SAMPLES_MESSAGE.SCREENING_PENDING);

export const SampleRowView: FC<TSampleRowProps> = (props): ReactElement => {
	const row = props.row;
	return (
		<Pressable
			accessibilityRole="button"
			onPress={(): void => router.push(sampleRoute(row.sampleId))}
			style={({ pressed }) => [styles.row, pressed && styles.pressed]}
			testID={`sample-row-${row.sampleId}`}
		>
			{row.photoUri ? (
				<Image source={{ uri: row.photoUri }} style={styles.thumb} />
			) : (
				<View style={[styles.thumb, styles.noPhoto]}>
					<Icon name="image-off-outline" color={COLOR.BASALT_MUTED} />
				</View>
			)}
			<View style={styles.body}>
				<View style={styles.titleRow}>
					<AppText variant={TEXT_VARIANT.TITLE}>{row.sampleId}</AppText>
					{row.syncStatus === SYNC_STATUS.SYNCED && row.sampleStatus ? (
						<SampleStatusChip status={row.sampleStatus} />
					) : (
						<SyncChip status={row.syncStatus} />
					)}
				</View>
				<AppText variant={TEXT_VARIANT.LABEL} bold numberOfLines={2}>
					{classSummary(row)}
				</AppText>
				<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
					{joinParts(
						[
							formatDateTime(row.capturedAt),
							row.pitBlock,
							row.capturedBy ? fillTemplate(SAMPLES_MESSAGE.BY, { name: row.capturedBy }) : null,
						],
						COMMON_MESSAGE.SEPARATOR,
					)}
				</AppText>
				<View style={styles.chips}>
					{row.gar ? (
						<Chip
							tone={CHIP_TONE.NEUTRAL}
							icon="fire"
							label={`${SAMPLES_MESSAGE.GAR} ${formatInterval(row.gar)} ${COMMON_MESSAGE.KCAL_PER_KG}`}
						/>
					) : null}
					{A.map(row.flags, (element) => (
						<Chip key={element} tone={CHIP_TONE.MINERAL} icon="diamond-stone" label={element} />
					))}
				</View>
			</View>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		gap: SPACE.MD,
		padding: SPACE.MD,
		minHeight: TOUCH.PRIMARY,
		borderRadius: RADIUS.LG,
		backgroundColor: COLOR.SANDSTONE_LIGHT,
	},
	pressed: { opacity: 0.85 },
	thumb: { width: 76, height: 76, borderRadius: RADIUS.MD, backgroundColor: COLOR.COAL },
	noPhoto: { backgroundColor: COLOR.SANDSTONE, alignItems: "center", justifyContent: "center" },
	body: { flex: 1, gap: 3, minWidth: 0 },
	titleRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: SPACE.SM,
		flexWrap: "wrap",
	},
	chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.XS, marginTop: 2 },
});
