import type { TTranslation } from "@/lib/i18n/locale";

export const ROCK_CLASS_LABEL_ID: TTranslation<Record<string, string>> = {
	coal_low_rank: "Batubara, tampilan peringkat rendah",
	coal_medium_rank: "Batubara, tampilan peringkat sedang",
	coal_high_rank: "Batubara, tampilan peringkat tinggi",
	sandstone: "Batupasir",
	claystone: "Batulempung",
	limestone: "Batugamping",
	quartz_vein: "Urat kuarsa",
	laterite: "Laterit",
};

export const RANK_LABEL_ID: TTranslation<Record<string, string>> = {
	lignite_b: "Lignit B",
	lignite_a: "Lignit A",
	subbituminous_c: "Subbituminus C",
	subbituminous_b: "Subbituminus B",
	subbituminous_a: "Subbituminus A",
	high_volatile_c_bituminous: "Bituminus volatil tinggi C",
	high_volatile_b_bituminous: "Bituminus volatil tinggi B",
	high_volatile_a_bituminous: "Bituminus volatil tinggi A",
	medium_volatile_bituminous: "Bituminus volatil sedang",
	low_volatile_bituminous: "Bituminus volatil rendah",
	semianthracite: "Semiantrasit",
	anthracite: "Antrasit",
	meta_anthracite: "Meta-antrasit",
};

export const BED_MOISTURE_LABEL_ID: TTranslation<Record<string, string>> = {
	equilibrium_moisture: "kadar air kesetimbangan situs",
	total_moisture: "kadar air total",
};
