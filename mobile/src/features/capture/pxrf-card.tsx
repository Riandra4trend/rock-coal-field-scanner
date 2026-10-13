import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { SecondaryButton } from "@/components/buttons";
import { CALLOUT_TONE, Callout } from "@/components/callout";
import { Card } from "@/components/card";
import type { TPxrfFile } from "@/features/capture/use-pxrf-file";
import { fillTemplate } from "@/lib/format";
import { normalizeSampleId } from "@/lib/validation/sample-id";
import { CAPTURE_MESSAGE } from "@/messages/capture/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TPxrfCardProps = {
	file: TPxrfFile | null;
	sampleId: string;
	onAttach: () => void;
	onRemove: () => void;
};

const LIST_SEPARATOR = ", ";

type TAttachedProps = { file: TPxrfFile; sampleId: string; onRemove: () => void };

const Attached: FC<TAttachedProps> = (props): ReactElement => {
	const current = normalizeSampleId(props.sampleId);
	const others = A.reject(props.file.preview.sampleIds, (id) => id === current);
	return (
		<View style={styles.file}>
			<AppText bold>{props.file.name}</AppText>
			<AppText color={COLOR.BASALT_MUTED}>
				{fillTemplate(CAPTURE_MESSAGE.PXRF_SUMMARY, {
					readings: props.file.preview.readings,
					elements: A.join(props.file.preview.elements, LIST_SEPARATOR),
				})}
			</AppText>
			{current && others.length > 0 ? (
				<Callout
					tone={CALLOUT_TONE.DANGER}
					small
					text={fillTemplate(CAPTURE_MESSAGE.PXRF_OTHER_SAMPLE, { ids: A.join(others, LIST_SEPARATOR) })}
				/>
			) : null}
			<SecondaryButton label={CAPTURE_MESSAGE.PXRF_REMOVE} icon="close" onPress={props.onRemove} />
		</View>
	);
};

export const PxrfCard: FC<TPxrfCardProps> = (props): ReactElement => (
	<Card title={CAPTURE_MESSAGE.PXRF_TITLE} icon="radioactive">
		{props.file ? (
			<Attached file={props.file} sampleId={props.sampleId} onRemove={props.onRemove} />
		) : (
			<View style={styles.file}>
				<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
					{CAPTURE_MESSAGE.PXRF_HINT}
				</AppText>
				<SecondaryButton
					label={CAPTURE_MESSAGE.PXRF_ATTACH}
					icon="file-delimited-outline"
					onPress={props.onAttach}
					testID="attach-pxrf"
				/>
			</View>
		)}
	</Card>
);

const styles = StyleSheet.create({ file: { gap: SPACE.SM } });
