import { useLocalSearchParams } from "expo-router";
import type { FC, ReactElement } from "react";
import { ResultScreen } from "@/features/result/result-screen";

const SampleRoute: FC = (): ReactElement => {
	const params = useLocalSearchParams<{ id: string }>();
	return <ResultScreen sampleId={decodeURIComponent(params.id ?? "")} />;
};

export default SampleRoute;
