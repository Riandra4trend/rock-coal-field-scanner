export const COLOR = {
	BASALT: "#1c1917",
	BASALT_MUTED: "#44403c",
	CHALK: "#fafaf9",
	SANDSTONE: "#d6c7a1",
	SANDSTONE_LIGHT: "#efe7d3",
	COAL: "#262626",
	ORE_GOLD: "#b8860b",
	SIGNAL_LIME: "#65a30d",
	ALERT_RED: "#dc2626",
} as const;

export const FONT = {
	REGULAR: "AtkinsonHyperlegible_400Regular",
	BOLD: "AtkinsonHyperlegible_700Bold",
} as const;

export const TYPE = {
	CAPTION: { fontSize: 15, lineHeight: 20 },
	BODY: { fontSize: 17, lineHeight: 24 },
	LABEL: { fontSize: 16, lineHeight: 22 },
	TITLE: { fontSize: 21, lineHeight: 28 },
	HEADLINE: { fontSize: 27, lineHeight: 34 },
	VALUE: { fontSize: 25, lineHeight: 32 },
} as const;

export const SPACE = {
	XS: 4,
	SM: 8,
	MD: 12,
	LG: 16,
	XL: 24,
	XXL: 32,
} as const;

export const RADIUS = {
	SM: 6,
	MD: 10,
	LG: 14,
	PILL: 999,
} as const;

export const BORDER = {
	THIN: 1,
	STRONG: 2,
} as const;

export const TOUCH = {
	MIN: 48,
	PRIMARY: 56,
} as const;

export const LAYOUT = {
	GUTTER: 16,
	MAX_WIDTH: 1180,
	WIDE: 900,
	SIDEBAR: 1100,
	SIDEBAR_WIDTH: 232,
	ACTION_WIDTH: 440,
} as const;

export type TColor = (typeof COLOR)[keyof typeof COLOR];
