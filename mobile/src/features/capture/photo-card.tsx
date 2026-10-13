import type { FC, ReactElement } from "react";
import { Image, StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { SecondaryButton } from "@/components/buttons";
import { Card } from "@/components/card";
import { Icon } from "@/components/icon";
import { fillTemplate } from "@/lib/format";
import type { TPhotoRef } from "@/lib/queue/types";
import { CAPTURE_MESSAGE } from "@/messages/capture/message";
import { COLOR, RADIUS, SPACE } from "@/theme/tokens";

export type TPhotoCardProps = { photo: TPhotoRef | null; onTake: () => void; onChoose: () => void };

export const PhotoCard: FC<TPhotoCardProps> = (props): ReactElement => (
	<Card title={CAPTURE_MESSAGE.PHOTO_LABEL} icon="camera-outline">
		{props.photo ? (
			<View style={styles.previewWrap}>
				<Image
					source={{ uri: props.photo.uri }}
					style={styles.preview}
					testID="photo-preview"
					accessibilityLabel={CAPTURE_MESSAGE.PHOTO_LABEL}
				/>
				<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
					{fillTemplate(CAPTURE_MESSAGE.PHOTO_SIZE, { width: props.photo.width, height: props.photo.height })}
				</AppText>
			</View>
		) : (
			<View style={styles.placeholder}>
				<Icon name="image-filter-hdr" size={40} color={COLOR.BASALT_MUTED} />
				<AppText color={COLOR.BASALT_MUTED} align="center">
					{CAPTURE_MESSAGE.PHOTO_HINT}
				</AppText>
			</View>
		)}
		<View style={styles.buttons}>
			<View style={styles.button}>
				<SecondaryButton
					label={CAPTURE_MESSAGE.TAKE_PHOTO}
					icon="camera"
					onPress={props.onTake}
					testID="take-photo"
				/>
			</View>
			<View style={styles.button}>
				<SecondaryButton
					label={props.photo ? CAPTURE_MESSAGE.REPLACE_PHOTO : CAPTURE_MESSAGE.CHOOSE_PHOTO}
					icon="image-outline"
					onPress={props.onChoose}
					testID="choose-photo"
				/>
			</View>
		</View>
	</Card>
);

const styles = StyleSheet.create({
	previewWrap: { gap: SPACE.XS },
	preview: { width: "100%", aspectRatio: 16 / 10, borderRadius: RADIUS.MD, backgroundColor: COLOR.COAL },
	placeholder: {
		aspectRatio: 16 / 10,
		borderRadius: RADIUS.MD,
		borderWidth: 2,
		borderStyle: "dashed",
		borderColor: COLOR.BASALT_MUTED,
		alignItems: "center",
		justifyContent: "center",
		gap: SPACE.SM,
		padding: SPACE.LG,
	},
	buttons: { flexDirection: "row", gap: SPACE.SM },
	button: { flex: 1 },
});
