import { router } from "expo-router";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { Card } from "@/components/card";
import { Columns } from "@/components/columns";
import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { DeviceCard } from "@/features/capture/device-card";
import { IdentityCard } from "@/features/capture/identity-card";
import { LocationCard } from "@/features/capture/location-card";
import { MeasurementsCard } from "@/features/capture/measurements-card";
import { PhotoCard } from "@/features/capture/photo-card";
import { PxrfCard } from "@/features/capture/pxrf-card";
import { type TCaptureForm, useCaptureForm } from "@/features/capture/use-capture-form";
import { CAPTURE_MESSAGE } from "@/messages/capture/message";
import { sampleRoute } from "@/shared/config";
import { COLOR, SPACE } from "@/theme/tokens";

type TFormProps = { form: TCaptureForm };

const SaveAction: FC<TFormProps> = (props): ReactElement => (
	<View style={styles.action}>
		{props.form.formError ? (
			<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.ALERT_RED}>
				{props.form.formError}
			</AppText>
		) : null}
		<PrimaryButton
			label={props.form.saving ? CAPTURE_MESSAGE.SAVING : CAPTURE_MESSAGE.SAVE}
			icon="content-save-outline"
			busy={props.form.saving}
			onPress={props.form.save}
			testID="save-sample"
		/>
	</View>
);

type TSavedNoticeProps = { sampleId: string };

const SavedNotice: FC<TSavedNoticeProps> = (props): ReactElement => (
	<Card title={CAPTURE_MESSAGE.SAVED_TITLE} icon="check-circle-outline" testID="saved-notice">
		<AppText>{CAPTURE_MESSAGE.SAVED_BODY}</AppText>
		<SecondaryButton
			label={CAPTURE_MESSAGE.VIEW_SAMPLE}
			icon="arrow-right"
			onPress={(): void => router.push(sampleRoute(props.sampleId))}
			testID="open-saved"
		/>
	</Card>
);

export const CaptureScreen: FC = (): ReactElement => {
	const form = useCaptureForm();
	return (
		<Screen
			title={CAPTURE_MESSAGE.TITLE}
			subtitle={CAPTURE_MESSAGE.SUBTITLE}
			testID="capture-screen"
			action={<SaveAction form={form} />}
		>
			{form.savedId ? <SavedNotice sampleId={form.savedId} /> : null}
			<Columns
				start={
					<>
						<PhotoCard photo={form.photo} onTake={form.takePhoto} onChoose={form.choosePhoto} />
						<DeviceCard device={form.device} />
						<IdentityCard form={form} />
						<LocationCard location={form.location} onRefresh={form.refreshLocation} />
					</>
				}
				end={
					<>
						<MeasurementsCard measurements={form.measurements} />
						<PxrfCard
							file={form.pxrf}
							sampleId={form.sampleId}
							onAttach={form.attachPxrf}
							onRemove={form.removePxrf}
						/>
						<TextField
							label={CAPTURE_MESSAGE.NOTES_LABEL}
							value={form.notes}
							onChange={form.setNotes}
							placeholder={CAPTURE_MESSAGE.NOTES_PLACEHOLDER}
							multiline
							autoCapitalize="sentences"
						/>
					</>
				}
			/>
		</Screen>
	);
};

const styles = StyleSheet.create({ action: { gap: SPACE.SM } });
