import { localized } from "@/lib/i18n/locale";
import { BED_MOISTURE_LABEL_ID, RANK_LABEL_ID, ROCK_CLASS_LABEL_ID } from "@/messages/labels/message.id";

export const ROCK_CLASS_LABEL_EN: Record<string, string> = {
	coal_low_rank: "Coal, low rank appearance",
	coal_medium_rank: "Coal, medium rank appearance",
	coal_high_rank: "Coal, high rank appearance",
	sandstone: "Sandstone",
	claystone: "Claystone",
	limestone: "Limestone",
	quartz_vein: "Quartz vein",
	laterite: "Laterite",
} as const;

export const RANK_LABEL_EN: Record<string, string> = {
	lignite_b: "Lignite B",
	lignite_a: "Lignite A",
	subbituminous_c: "Subbituminous C",
	subbituminous_b: "Subbituminous B",
	subbituminous_a: "Subbituminous A",
	high_volatile_c_bituminous: "High volatile C bituminous",
	high_volatile_b_bituminous: "High volatile B bituminous",
	high_volatile_a_bituminous: "High volatile A bituminous",
	medium_volatile_bituminous: "Medium volatile bituminous",
	low_volatile_bituminous: "Low volatile bituminous",
	semianthracite: "Semianthracite",
	anthracite: "Anthracite",
	meta_anthracite: "Meta-anthracite",
} as const;

export const BED_MOISTURE_LABEL_EN: Record<string, string> = {
	equilibrium_moisture: "site equilibrium moisture",
	total_moisture: "total moisture",
} as const;

export const labelFor = (labels: Record<string, string>, key: string): string => labels[key] ?? key;

export const ROCK_CLASS_LABEL = localized(ROCK_CLASS_LABEL_EN, ROCK_CLASS_LABEL_ID);
export const RANK_LABEL = localized(RANK_LABEL_EN, RANK_LABEL_ID);
export const BED_MOISTURE_LABEL = localized(BED_MOISTURE_LABEL_EN, BED_MOISTURE_LABEL_ID);
