import { Tabs } from "expo-router";
import type { FC, ReactElement } from "react";
import { Icon, type TIconName } from "@/components/icon";
import { useAppState } from "@/hooks/use-app-state";
import { useLayout } from "@/hooks/use-layout";
import { countByStatus, pendingCount } from "@/lib/queue/queue";
import { COMMON_MESSAGE } from "@/messages/common/message";
import { COLOR, FONT, LAYOUT } from "@/theme/tokens";

const tabIcon =
	(name: TIconName) =>
	(state: { focused: boolean }): ReactElement => (
		<Icon name={name} size={26} color={state.focused ? COLOR.BASALT : COLOR.BASALT_MUTED} />
	);

const TabsLayout: FC = (): ReactElement => {
	const layout = useLayout();
	const pending = useAppState((state) => pendingCount(countByStatus(state.queue)));
	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarPosition: layout.sidebar ? "left" : "bottom",
				tabBarVariant: layout.sidebar ? "material" : "uikit",
				tabBarLabelPosition: layout.sidebar ? "beside-icon" : "below-icon",
				tabBarActiveTintColor: COLOR.BASALT,
				tabBarInactiveTintColor: COLOR.BASALT_MUTED,
				tabBarActiveBackgroundColor: COLOR.SANDSTONE_LIGHT,
				tabBarStyle: {
					backgroundColor: COLOR.CHALK,
					borderColor: COLOR.SANDSTONE,
					minHeight: 64,
					width: layout.sidebar ? LAYOUT.SIDEBAR_WIDTH : undefined,
					minWidth: layout.sidebar ? LAYOUT.SIDEBAR_WIDTH : undefined,
				},
				tabBarItemStyle: { minHeight: 56 },
				tabBarLabelStyle: { fontFamily: FONT.BOLD, fontSize: 14 },
				tabBarBadgeStyle: { backgroundColor: COLOR.BASALT, color: COLOR.CHALK, fontFamily: FONT.BOLD },
				sceneStyle: { backgroundColor: COLOR.CHALK },
			}}
		>
			<Tabs.Screen
				name="index"
				options={{ title: COMMON_MESSAGE.TAB_CAPTURE, tabBarIcon: tabIcon("camera-plus-outline") }}
			/>
			<Tabs.Screen
				name="samples"
				options={{
					title: COMMON_MESSAGE.TAB_SAMPLES,
					tabBarIcon: tabIcon("format-list-checks"),
					tabBarBadge: pending > 0 ? pending : undefined,
				}}
			/>
			<Tabs.Screen
				name="lab"
				options={{ title: COMMON_MESSAGE.TAB_LAB, tabBarIcon: tabIcon("flask-outline") }}
			/>
			<Tabs.Screen
				name="settings"
				options={{ title: COMMON_MESSAGE.TAB_SETTINGS, tabBarIcon: tabIcon("cog-outline") }}
			/>
		</Tabs>
	);
};

export default TabsLayout;
