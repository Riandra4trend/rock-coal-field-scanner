import type { FC, ReactElement } from "react";
import { Image, StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Icon } from "@/components/icon";
import { KeyValue } from "@/components/key-value";
import { SampleStatusChip } from "@/components/status-chips";
import type { TSampleView } from "@/lib/api/types";
import { fillTemplate, formatCoordinate, formatDateTime, formatNumber } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { BORDER, COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TSampleHeaderProps = { view: TSampleView; photoUri: string | null };

const THUMB = 112;

type TThumbProps = { uri: string | null; label: string };

const Thumb: FC<TThumbProps> = (props): ReactElement =>
	props.uri ? (
		<Image
			source={{ uri: props.uri }}
			style={styles.thumb}
			accessibilityLabel={props.label}
			testID="result-photo"
		/>
	) : (
		<View style={[styles.thumb, styles.noPhoto]}>
			<Icon name="image-off-outline" size={32} color={COLOR.BASALT_MUTED} />
		</View>
	);

const position = (view: TSampleView): string =>
	view.location
		? `${formatCoordinate(view.location.latitude, view.location.longitude)}${
				view.location.accuracy_m === null
					? ""
					: ` (${fillTemplate(RESULT_MESSAGE.ACCURACY, { metres: formatNumber(view.location.accuracy_m) })})`
			}`
		: COMMON_MESSAGE.NOT_SET;

export const SampleHeader: FC<TSampleHeaderProps> = (props): ReactElement => {
	const view = props.view;
	return (
		<View style={styles.wrap} testID="sample-header">
			<View style={styles.top}>
				<Thumb uri={props.photoUri} label={view.sample_id} />
				<View style={styles.identity}>
					<AppText variant={TEXT_VARIANT.HEADLINE}>{view.sample_id}</AppText>
					<SampleStatusChip status={view.status} />
					<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
						{fillTemplate(RESULT_MESSAGE.CAPTURED, { time: formatDateTime(view.captured_at) })}
					</AppText>
				</View>
			</View>
			<View>
				<KeyValue label={RESULT_MESSAGE.SAMPLER} value={view.captured_by ?? COMMON_MESSAGE.NOT_SET} />
				<KeyValue label={RESULT_MESSAGE.BLOCK} value={view.pit_block ?? COMMON_MESSAGE.NOT_SET} />
				<KeyValue label={RESULT_MESSAGE.POSITION} value={position(view)} />
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	wrap: { gap: SPACE.MD },
	top: { flexDirection: "row", alignItems: "center", gap: SPACE.LG },
	thumb: {
		width: THUMB,
		height: THUMB,
		borderRadius: RADIUS.MD,
		backgroundColor: COLOR.COAL,
		borderWidth: BORDER.THIN,
		borderColor: COLOR.BASALT,
	},
	noPhoto: { backgroundColor: COLOR.SANDSTONE, alignItems: "center", justifyContent: "center" },
	identity: { flex: 1, gap: SPACE.XS, alignItems: "flex-start", minWidth: 0 },
});
