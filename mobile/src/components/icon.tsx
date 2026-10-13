import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps, FC, ReactElement } from "react";
import { COLOR, type TColor } from "@/theme/tokens";

export type TIconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export type TIconProps = { name: TIconName; size?: number; color?: TColor };

export const Icon: FC<TIconProps> = (props): ReactElement => (
	<MaterialCommunityIcons name={props.name} size={props.size ?? 22} color={props.color ?? COLOR.BASALT} />
);
