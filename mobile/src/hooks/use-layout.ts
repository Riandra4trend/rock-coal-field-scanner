import { useWindowDimensions } from "react-native";
import { LAYOUT } from "@/theme/tokens";

export type TLayout = { wide: boolean; sidebar: boolean; width: number };

export const useLayout = (): TLayout => {
	const { width } = useWindowDimensions();
	return { wide: width >= LAYOUT.WIDE, sidebar: width >= LAYOUT.SIDEBAR, width };
};
