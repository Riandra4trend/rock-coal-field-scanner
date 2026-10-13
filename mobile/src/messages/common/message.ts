import { localized } from "@/lib/i18n/locale";
import { COMMON_MESSAGE_ID } from "@/messages/common/message.id";

export const COMMON_MESSAGE_EN = {
	BANNER: "Indicative screening, not an assay",
	SYNTHETIC_DATA: "Synthetic demo data",
	RETRY: "Try again",
	LOADING: "Loading",
	NOT_SET: "-",
	TO: "to",
	SEPARATOR: "  |  ",
	SET_SEPARATOR: " / ",
	LIST_SEPARATOR: ", ",
	WIB: "WIB",
	NORTH: "N",
	SOUTH: "S",
	EAST: "E",
	WEST: "W",
	KCAL_PER_KG: "kcal/kg",
	MJ_PER_KG: "MJ/kg",
	BTU_PER_LB: "Btu/lb",
	PPM: "ppm",
	PERCENT_UNIT: "%",
	TAB_CAPTURE: "Capture",
	TAB_SAMPLES: "Samples",
	TAB_LAB: "Lab",
	TAB_SETTINGS: "Settings",
	BACK: "Back",
	SITE_COAL: "Demo coal pit, Kaltim",
	SITE_MINERAL: "Demo prospect, Sultra",
} as const;

export const COMMON_MESSAGE = localized(COMMON_MESSAGE_EN, COMMON_MESSAGE_ID);
