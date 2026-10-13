import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import { KeyValue } from "@/components/key-value";
import { Segmented } from "@/components/segmented";
import { TextField } from "@/components/text-field";
import type { TMeasurementsHandle } from "@/features/capture/use-measurements";
import { formatNumber } from "@/lib/format";
import { MEASUREMENT_FIELD, type TMeasurementField } from "@/lib/validation/measurements";
import { CAPTURE_MESSAGE, MEASUREMENT_ERROR_MESSAGE } from "@/messages/capture/message";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { FIELD_BASIS } from "@/shared/domain";
import { COLOR, SPACE } from "@/theme/tokens";

export type TMeasurementsCardProps = { measurements: TMeasurementsHandle };

const BASIS_SEGMENTS = [
	{ key: FIELD_BASIS.AS_RECEIVED, label: CAPTURE_MESSAGE.BASIS_AR },
	{ key: FIELD_BASIS.AIR_DRIED, label: CAPTURE_MESSAGE.BASIS_AD },
];

type TMeasureFieldProps = {
	handle: TMeasurementsHandle;
	field: TMeasurementField;
	label: string;
	hint?: string;
};

const MeasureField: FC<TMeasureFieldProps> = (props): ReactElement => {
	const errors = props.handle.result.ok ? {} : props.handle.result.errors;
	const error = errors[props.field];
	return (
		<View style={styles.cell}>
			<TextField
				label={props.label}
				value={props.handle.input[props.field]}
				onChange={(value): void => props.handle.setField(props.field, value)}
				keyboardType="decimal-pad"
				unit={COMMON_MESSAGE.PERCENT_UNIT}
				hint={props.hint}
				error={error ? MEASUREMENT_ERROR_MESSAGE[error] : null}
				testID={`measure-${props.field}`}
			/>
		</View>
	);
};

export const MeasurementsCard: FC<TMeasurementsCardProps> = (props): ReactElement => {
	const handle = props.measurements;
	const fixedCarbon = handle.result.fixedCarbon;
	return (
		<Card title={CAPTURE_MESSAGE.MEASUREMENTS_TITLE} icon="beaker-outline" testID="measurements-card">
			<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
				{CAPTURE_MESSAGE.MEASUREMENTS_HINT}
			</AppText>
			<Segmented
				label={CAPTURE_MESSAGE.BASIS_LABEL}
				segments={BASIS_SEGMENTS}
				selected={handle.input.basis}
				onSelect={handle.setBasis}
			/>
			<View style={styles.grid}>
				<MeasureField
					handle={handle}
					field={MEASUREMENT_FIELD.TOTAL_MOISTURE}
					label={CAPTURE_MESSAGE.TOTAL_MOISTURE}
				/>
				{handle.input.basis === FIELD_BASIS.AIR_DRIED ? (
					<MeasureField
						handle={handle}
						field={MEASUREMENT_FIELD.AIR_DRIED_MOISTURE}
						label={CAPTURE_MESSAGE.AIR_DRIED_MOISTURE}
					/>
				) : null}
				<MeasureField handle={handle} field={MEASUREMENT_FIELD.ASH} label={CAPTURE_MESSAGE.ASH} />
				<MeasureField
					handle={handle}
					field={MEASUREMENT_FIELD.VOLATILE_MATTER}
					label={CAPTURE_MESSAGE.VOLATILE_MATTER}
				/>
				<MeasureField
					handle={handle}
					field={MEASUREMENT_FIELD.FIXED_CARBON}
					label={CAPTURE_MESSAGE.FIXED_CARBON_MEASURED}
					hint={CAPTURE_MESSAGE.FIXED_CARBON_HINT}
				/>
				<MeasureField
					handle={handle}
					field={MEASUREMENT_FIELD.TOTAL_SULFUR}
					label={CAPTURE_MESSAGE.TOTAL_SULFUR}
					hint={CAPTURE_MESSAGE.TOTAL_SULFUR_HINT}
				/>
			</View>
			<KeyValue
				label={CAPTURE_MESSAGE.FIXED_CARBON}
				value={
					fixedCarbon === null
						? COMMON_MESSAGE.NOT_SET
						: `${formatNumber(fixedCarbon, 1)} ${COMMON_MESSAGE.PERCENT_UNIT}`
				}
				testID="fixed-carbon"
			/>
		</Card>
	);
};

const styles = StyleSheet.create({
	grid: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: SPACE.MD },
	cell: { flexGrow: 1, flexBasis: 150, minWidth: 0 },
});
