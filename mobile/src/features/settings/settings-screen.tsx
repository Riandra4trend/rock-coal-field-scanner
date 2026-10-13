import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { AppText } from "@/components/app-text";
import { PrimaryButton, SecondaryButton } from "@/components/buttons";
import { Card } from "@/components/card";
import { Columns } from "@/components/columns";
import { KeyValue } from "@/components/key-value";
import { Screen } from "@/components/screen";
import { Segmented } from "@/components/segmented";
import { TextField } from "@/components/text-field";
import { type TSettingsForm, useSettingsForm } from "@/features/settings/use-settings-form";
import { fillTemplate } from "@/lib/format";
import { LOCALES } from "@/lib/i18n/locale";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { LOCALE_NAME, SETTINGS_MESSAGE } from "@/messages/settings/message";
import { SITE } from "@/shared/config";

const siteLabel = (siteId: string): string =>
	match(siteId)
		.with(SITE.COAL, () => COMMON_MESSAGE.SITE_COAL)
		.with(SITE.MINERAL, () => COMMON_MESSAGE.SITE_MINERAL)
		.otherwise((other) => other);

const LANGUAGE_SEGMENTS = A.map(LOCALES, (locale) => ({ key: locale, label: LOCALE_NAME[locale] }));

type TFormProps = { form: TSettingsForm };

const AboutCard: FC<TFormProps> = (props): ReactElement => (
	<Card title={SETTINGS_MESSAGE.ABOUT} icon="information-outline">
		<KeyValue label={SETTINGS_MESSAGE.APP_VERSION} value={props.form.appVersion} />
		<KeyValue
			label={SETTINGS_MESSAGE.SERVER_STATUS}
			value={match(props.form.serverReachable)
				.with(true, () => SETTINGS_MESSAGE.SERVER_OK)
				.with(false, () => SETTINGS_MESSAGE.SERVER_DOWN)
				.with(null, () => COMMON_MESSAGE.LOADING)
				.exhaustive()}
		/>
		<KeyValue
			label={SETTINGS_MESSAGE.API_VERSION}
			value={props.form.health?.version ?? COMMON_MESSAGE.NOT_SET}
		/>
		<KeyValue
			label={SETTINGS_MESSAGE.MODEL}
			value={props.form.health ? props.form.health.model.model_version : COMMON_MESSAGE.NOT_SET}
		/>
		<KeyValue
			label={SETTINGS_MESSAGE.QUEUE}
			value={fillTemplate(SETTINGS_MESSAGE.QUEUE_DETAIL, {
				pending: props.form.pending,
				synced: props.form.counts.synced,
			})}
		/>
		<SecondaryButton
			label={SETTINGS_MESSAGE.CLEAR_SYNCED}
			icon="broom"
			onPress={(): void => props.form.clearSynced(SETTINGS_MESSAGE.CLEARED)}
		/>
	</Card>
);

export const SettingsScreen: FC = (): ReactElement => {
	const form = useSettingsForm();
	return (
		<Screen
			title={SETTINGS_MESSAGE.TITLE}
			subtitle={SETTINGS_MESSAGE.SUBTITLE}
			testID="settings-screen"
			action={
				<PrimaryButton
					label={SETTINGS_MESSAGE.SAVE}
					icon="content-save-outline"
					onPress={(): void => form.save(SETTINGS_MESSAGE.SAVED)}
				/>
			}
		>
			{form.notice ? <AppText bold>{form.notice}</AppText> : null}
			<Columns
				start={
					<Card title={SETTINGS_MESSAGE.SITE} icon="map-outline">
						<Segmented
							segments={A.map(form.siteIds, (siteId) => ({ key: siteId, label: siteLabel(siteId) }))}
							selected={form.siteId}
							onSelect={form.setSiteId}
						/>
						<TextField
							label={SETTINGS_MESSAGE.SAMPLER}
							value={form.samplerName}
							onChange={form.setSamplerName}
							placeholder={SETTINGS_MESSAGE.SAMPLER_PLACEHOLDER}
							autoCapitalize="words"
						/>
						<TextField
							label={SETTINGS_MESSAGE.SERVER}
							value={form.apiUrl}
							onChange={form.setApiUrl}
							hint={SETTINGS_MESSAGE.SERVER_HINT}
							keyboardType="url"
						/>
						<Segmented
							label={SETTINGS_MESSAGE.LANGUAGE}
							segments={LANGUAGE_SEGMENTS}
							selected={form.locale}
							onSelect={form.setLocale}
							testID="language"
						/>
					</Card>
				}
				end={<AboutCard form={form} />}
			/>
		</Screen>
	);
};
