import type { FC, ReactElement, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useLayout } from "@/hooks/use-layout";
import { SPACE } from "@/theme/tokens";

export type TColumnsProps = { start: ReactNode; end: ReactNode };

export const Columns: FC<TColumnsProps> = (props): ReactElement => {
	const layout = useLayout();
	return (
		<View style={layout.wide ? styles.row : styles.stack}>
			<View style={layout.wide ? styles.cell : styles.stack}>{props.start}</View>
			<View style={layout.wide ? styles.cell : styles.stack}>{props.end}</View>
		</View>
	);
};

const styles = StyleSheet.create({
	row: { flexDirection: "row", alignItems: "flex-start", gap: SPACE.LG },
	cell: { flex: 1, gap: SPACE.LG, minWidth: 0 },
	stack: { gap: SPACE.LG },
});
