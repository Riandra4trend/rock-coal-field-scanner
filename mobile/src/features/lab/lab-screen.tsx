import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { match, P } from "ts-pattern";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { PrimaryButton } from "@/components/buttons";
import { Columns } from "@/components/columns";
import { Screen } from "@/components/screen";
import { EmptyState, ErrorState, errorText, LoadingState } from "@/components/states";
import { BiasCard, CalibrationList, ResidualTable } from "@/features/lab/lab-details";
import { DriftCard, SummaryTiles } from "@/features/lab/lab-summary";
import { ResidualChart } from "@/features/lab/residual-chart";
import { type TReconciliationView, useReconciliation } from "@/features/lab/use-reconciliation";
import { REMOTE_STATUS } from "@/hooks/use-remote";
import type { TReconciliation } from "@/lib/api/lab-types";
import { joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { LAB_MESSAGE } from "@/messages/lab/message";
import { SITE } from "@/shared/config";
import { COLOR, SPACE } from "@/theme/tokens";

type TReportProps = { report: TReconciliation };

const Report: FC<TReportProps> = (props): ReactElement =>
	props.report.pairs === 0 && props.report.calibrations.length === 0 ? (
		<EmptyState icon="flask-empty-outline" title={LAB_MESSAGE.EMPTY_TITLE} body={LAB_MESSAGE.EMPTY_BODY} />
	) : (
		<>
			<SummaryTiles report={props.report} />
			<Columns
				start={
					<>
						<DriftCard report={props.report} />
						<ResidualChart rows={props.report.residuals} />
						<ResidualTable report={props.report} />
					</>
				}
				end={
					<>
						<CalibrationList report={props.report} />
						<BiasCard report={props.report} />
					</>
				}
			/>
		</>
	);

type TViewProps = { view: TReconciliationView };

const Body: FC<TViewProps> = (props): ReactElement =>
	match(props.view.remote)
		.with({ data: P.nonNullable }, (state) => <Report report={state.data} />)
		.with({ status: REMOTE_STATUS.FAILURE }, (state) => (
			<ErrorState error={state.error} onRetry={props.view.reload} />
		))
		.otherwise(() => <LoadingState />);

const siteName = (siteId: string): string =>
	match(siteId)
		.with(SITE.COAL, () => COMMON_MESSAGE.SITE_COAL)
		.with(SITE.MINERAL, () => COMMON_MESSAGE.SITE_MINERAL)
		.otherwise((other) => other);

export const LabScreen: FC = (): ReactElement => {
	const view = useReconciliation();
	return (
		<Screen
			title={LAB_MESSAGE.TITLE}
			subtitle={joinParts([LAB_MESSAGE.SUBTITLE, siteName(view.siteId)], COMMON_MESSAGE.SEPARATOR)}
			testID="lab-screen"
			action={
				<View style={styles.action}>
					{view.importError ? (
						<AppText variant={TEXT_VARIANT.CAPTION} bold color={COLOR.ALERT_RED}>
							{errorText(view.importError)}
						</AppText>
					) : null}
					<PrimaryButton
						label={view.importing ? LAB_MESSAGE.IMPORTING : LAB_MESSAGE.IMPORT}
						icon="file-upload-outline"
						busy={view.importing}
						onPress={view.importResults}
						testID="import-lab"
					/>
				</View>
			}
		>
			{view.notice ? <AppText bold>{view.notice}</AppText> : null}
			<Body view={view} />
		</Screen>
	);
};

const styles = StyleSheet.create({ action: { gap: SPACE.SM } });
