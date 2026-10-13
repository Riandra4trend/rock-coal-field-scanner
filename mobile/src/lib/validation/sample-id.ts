import { A, S } from "@mobily/ts-belt";
import { SAMPLE_ID_PATTERN } from "@/shared/domain";

const URL_LIKE = /^[a-z]+:\/\//i;

export const normalizeSampleId = (raw: string): string => {
	const trimmed = raw.trim();
	const lastSegment = URL_LIKE.test(trimmed)
		? (A.last(S.split(trimmed.replace(/\/+$/, ""), "/")) ?? "")
		: trimmed;
	return lastSegment.toUpperCase().replace(/\s+/g, "-").replace(/_/g, "-");
};

export const isValidSampleId = (sampleId: string): boolean => SAMPLE_ID_PATTERN.test(sampleId);
