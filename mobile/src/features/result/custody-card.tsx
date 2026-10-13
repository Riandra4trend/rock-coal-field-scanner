import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { StyleSheet, View } from "react-native";
import { AppText, TEXT_VARIANT } from "@/components/app-text";
import { Card } from "@/components/card";
import type { TCustody } from "@/lib/api/types";
import { formatDateTime, joinParts } from "@/lib/format";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { CUSTODY_LABEL } from "@/messages/result/message";
import { COLOR, SPACE } from "@/theme/tokens";

export type TCustodyCardProps = { title: string; events: TCustody[] };

export const CustodyCard: FC<TCustodyCardProps> = (props): ReactElement => (
	<Card title={props.title} icon="link-variant" testID="custody-card">
		<View style={styles.timeline}>
			{A.mapWithIndex(props.events, (index, event) => (
				<View key={`${event.event}-${index}`} style={styles.event}>
					<View style={[styles.dot, index === props.events.length - 1 ? styles.dotLast : null]} />
					<View style={styles.text}>
						<AppText variant={TEXT_VARIANT.LABEL} bold>
							{CUSTODY_LABEL[event.event]}
						</AppText>
						<AppText variant={TEXT_VARIANT.CAPTION} color={COLOR.BASALT_MUTED}>
							{joinParts([formatDateTime(event.at), event.actor, event.detail], COMMON_MESSAGE.SEPARATOR)}
						</AppText>
					</View>
				</View>
			))}
		</View>
	</Card>
);

const styles = StyleSheet.create({
	timeline: {
		gap: SPACE.MD,
		borderLeftWidth: 2,
		borderLeftColor: COLOR.BASALT_MUTED,
		marginLeft: 6,
		paddingLeft: SPACE.LG,
	},
	event: { flexDirection: "row", gap: SPACE.SM },
	dot: {
		position: "absolute",
		left: -SPACE.LG - 8,
		top: 4,
		width: 14,
		height: 14,
		borderRadius: 7,
		backgroundColor: COLOR.CHALK,
		borderWidth: 2,
		borderColor: COLOR.BASALT,
	},
	dotLast: { backgroundColor: COLOR.BASALT },
	text: { gap: 2, flex: 1 },
});
