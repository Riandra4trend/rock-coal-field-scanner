import { router } from "expo-router";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { SecondaryButton } from "@/components/buttons";
import { Card } from "@/components/card";
import { TextField } from "@/components/text-field";
import type { TCaptureForm } from "@/features/capture/use-capture-form";
import { CAPTURE_MESSAGE } from "@/messages/capture/message";
import { ROUTE } from "@/shared/config";
import { SPACE } from "@/theme/tokens";

export type TIdentityCardProps = { form: TCaptureForm };

export const IdentityCard: FC<TIdentityCardProps> = (props): ReactElement => (
	<Card title={CAPTURE_MESSAGE.SAMPLE_ID_LABEL} icon="barcode">
		<TextField
			label={CAPTURE_MESSAGE.SAMPLE_ID_LABEL}
			value={props.form.sampleId}
			onChange={props.form.setSampleId}
			placeholder={CAPTURE_MESSAGE.SAMPLE_ID_PLACEHOLDER}
			hint={CAPTURE_MESSAGE.SAMPLE_ID_HINT}
			error={props.form.sampleIdError}
			autoCapitalize="characters"
			testID="sample-id"
		/>
		<SecondaryButton
			label={CAPTURE_MESSAGE.SCAN_LABEL}
			icon="qrcode-scan"
			onPress={(): void => router.push(ROUTE.SCAN)}
		/>
		<View style={styles.gap} />
		<TextField
			label={CAPTURE_MESSAGE.BLOCK_LABEL}
			value={props.form.pitBlock}
			onChange={props.form.setPitBlock}
			placeholder={CAPTURE_MESSAGE.BLOCK_PLACEHOLDER}
			autoCapitalize="characters"
			testID="pit-block"
		/>
	</Card>
);

const styles = StyleSheet.create({ gap: { height: SPACE.XS } });
