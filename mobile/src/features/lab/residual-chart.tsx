import { A } from "@mobily/ts-belt";
import { type FC, type ReactElement, useState } from "react";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Rect, Text as SvgText } from "react-native-svg";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { chartGeometry } from "@/features/lab/chart-geometry";
import type { TResidualRow } from "@/lib/api/lab-types";
import { formatSigned } from "@/lib/format";
import { LAB_MESSAGE } from "@/messages/lab/message";
import { COLOR, FONT, SPACE } from "@/theme/tokens";

export type TResidualChartProps = { rows: TResidualRow[] };

const HEIGHT = 260;
const DOT = 5;

const Legend: FC = (): ReactElement => (
	<View style={styles.legend}>
		<View style={styles.legendItem}>
			<View style={[styles.swatch, styles.inside]} />
			<AppText variant={TEXT_VARIANT.CAPTION}>{LAB_MESSAGE.CHART_INSIDE}</AppText>
		</View>
		<View style={styles.legendItem}>
			<View style={[styles.swatch, styles.outside]} />
			<AppText variant={TEXT_VARIANT.CAPTION}>{LAB_MESSAGE.CHART_OUTSIDE}</AppText>
		</View>
		<View style={styles.legendItem}>
			<View style={[styles.swatch, styles.band]} />
			<AppText variant={TEXT_VARIANT.CAPTION}>{LAB_MESSAGE.CHART_INTERVAL}</AppText>
		</View>
	</View>
);

export const ResidualChart: FC<TResidualChartProps> = (props): ReactElement => {
	const [width, setWidth] = useState(0);
	const geometry = chartGeometry(props.rows, width, HEIGHT);
	return (
		<Card title={LAB_MESSAGE.CHART_TITLE} icon="chart-scatter-plot" testID="residual-chart">
			<View
				onLayout={(event: LayoutChangeEvent): void => setWidth(event.nativeEvent.layout.width)}
				style={styles.plot}
			>
				{width > 0 ? (
					<Svg width={width} height={HEIGHT}>
						{A.map(geometry.ticks, (tick) => (
							<SvgText
								key={`t${tick.value}`}
								x={geometry.plotLeft - 8}
								y={tick.y + 4}
								fontSize={12}
								fill={COLOR.BASALT_MUTED}
								textAnchor="end"
								fontFamily={FONT.REGULAR}
							>
								{formatSigned(tick.value)}
							</SvgText>
						))}
						{A.map(geometry.batches, (batch) => (
							<SvgText
								key={`b${batch.x}`}
								x={batch.x + 4}
								y={14}
								fontSize={12}
								fill={COLOR.BASALT}
								fontFamily={FONT.BOLD}
							>
								{batch.label}
							</SvgText>
						))}
						{A.map(geometry.batches, (batch) => (
							<Line
								key={`l${batch.x}`}
								x1={batch.x}
								x2={batch.x}
								y1={18}
								y2={HEIGHT}
								stroke={COLOR.BASALT_MUTED}
								strokeDasharray="4 4"
							/>
						))}
						{A.map(geometry.points, (point) => (
							<Rect
								key={`r${point.sampleId}`}
								x={point.x - geometry.barWidth / 2}
								y={point.barTop}
								width={geometry.barWidth}
								height={point.barBottom - point.barTop}
								fill={COLOR.SANDSTONE}
							/>
						))}
						<Line
							x1={geometry.plotLeft}
							x2={geometry.plotRight}
							y1={geometry.zeroY}
							y2={geometry.zeroY}
							stroke={COLOR.BASALT}
							strokeWidth={1.5}
						/>
						{A.map(geometry.points, (point) => (
							<Circle
								key={`c${point.sampleId}`}
								cx={point.x}
								cy={point.y}
								r={DOT}
								fill={point.inside ? COLOR.BASALT : COLOR.CHALK}
								stroke={point.inside ? COLOR.BASALT : COLOR.ALERT_RED}
								strokeWidth={2.5}
							/>
						))}
					</Svg>
				) : null}
			</View>
			<Legend />
		</Card>
	);
};

const styles = StyleSheet.create({
	plot: { width: "100%", minHeight: HEIGHT },
	legend: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.LG },
	legendItem: { flexDirection: "row", alignItems: "center", gap: SPACE.XS },
	swatch: { width: 14, height: 14, borderRadius: 7 },
	inside: { backgroundColor: COLOR.BASALT },
	outside: { backgroundColor: COLOR.CHALK, borderWidth: 2.5, borderColor: COLOR.ALERT_RED },
	band: { backgroundColor: COLOR.SANDSTONE, borderRadius: 2 },
});
