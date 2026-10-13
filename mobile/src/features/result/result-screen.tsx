import type { FC, ReactElement } from "react";
import { match, P } from "ts-pattern";
import { SecondaryButton } from "@/components/buttons";
import { Columns } from "@/components/columns";
import { Screen } from "@/components/screen";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { CoalCard } from "@/features/result/coal-card";
import { CustodyCard } from "@/features/result/custody-card";
import { LabCard } from "@/features/result/lab-card";
import { MineralCard } from "@/features/result/mineral-card";
import { RankCard } from "@/features/result/rank-card";
import {
	DispatchAction,
	DispatchCard,
	PendingResult,
	type TResultProps,
} from "@/features/result/result-parts";
import { RockCard } from "@/features/result/rock-card";
import { SampleHeader } from "@/features/result/sample-header";
import { type TSampleResult, useSampleResult } from "@/features/result/use-sample-result";
import { REMOTE_STATUS } from "@/hooks/use-remote";
import type { TSampleView } from "@/lib/api/types";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { RESULT_MESSAGE } from "@/messages/result/message";
import { ROUTE } from "@/shared/config";
import { SYNC_STATUS } from "@/shared/domain";
import { goBack } from "@/state/navigation";

const NOT_FOUND = 404;

type TViewProps = { result: TSampleResult; view: TSampleView };

const ResultBody: FC<TViewProps> = (props): ReactElement => {
	const view = props.view;
	return (
		<Columns
			start={
				<>
					<SampleHeader view={view} photoUri={props.result.photoUri} />
					{view.rock ? <RockCard rock={view.rock} /> : null}
					{view.xrf ? <MineralCard xrf={view.xrf} /> : null}
				</>
			}
			end={
				<>
					{view.coal ? (
						<CoalCard
							coal={view.coal}
							field={view.field_proximate}
							labGar={view.lab?.coal?.lab_gar_kcal_per_kg ?? null}
						/>
					) : null}
					{view.coal?.rank ? <RankCard rank={view.coal.rank} /> : null}
					{view.lab ? <LabCard lab={view.lab} /> : null}
					{props.result.canDispatch ? <DispatchCard result={props.result} /> : null}
					<CustodyCard title={RESULT_MESSAGE.CUSTODY_TITLE} events={view.custody} />
				</>
			}
		/>
	);
};

const Body: FC<TResultProps> = (props): ReactElement => {
	const result = props.result;
	const pending = result.local && result.local.status !== SYNC_STATUS.SYNCED ? result.local : null;
	return match({ view: result.view, pending, remote: result.remote })
		.with({ view: P.nonNullable }, (state) => <ResultBody result={result} view={state.view} />)
		.with({ pending: P.nonNullable }, (state) => <PendingResult item={state.pending} />)
		.with({ remote: { status: REMOTE_STATUS.FAILURE, error: { status: NOT_FOUND } } }, () => (
			<EmptyState icon="file-question-outline" title={result.sampleId} body={RESULT_MESSAGE.NOT_FOUND} />
		))
		.with({ remote: { status: REMOTE_STATUS.FAILURE } }, (state) => (
			<ErrorState error={state.remote.error} onRetry={result.reload} />
		))
		.otherwise(() => <LoadingState />);
};

type TResultScreenProps = { sampleId: string };

export const ResultScreen: FC<TResultScreenProps> = (props): ReactElement => {
	const result = useSampleResult(props.sampleId);
	return (
		<Screen
			title={RESULT_MESSAGE.TITLE}
			subtitle={RESULT_MESSAGE.SUBTITLE}
			testID="result-screen"
			header={
				<SecondaryButton
					label={COMMON_MESSAGE.BACK}
					icon="arrow-left"
					compact
					onPress={(): void => goBack(ROUTE.SAMPLES)}
				/>
			}
			action={result.canDispatch ? <DispatchAction result={result} /> : undefined}
		>
			<Body result={result} />
		</Screen>
	);
};
