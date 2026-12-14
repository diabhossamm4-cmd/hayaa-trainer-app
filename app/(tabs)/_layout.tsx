/**
 * Tabs Layout
 * Bottom tab navigation for main app screens (closer to Figma)
 */

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { I18nManager, StyleSheet, Text, View } from "react-native";

type TabRoute = "dashboard" | "schedule" | "attendance" | "profile";
type TabKey = "home" | "sessions" | "location" | "profile";

type TabItem = {
  name: TabRoute;
  title: string;
  icon: TabKey;
};

export default function TabsLayout() {
  const { t, i18n } = useTranslation();

  const isRTL =
    typeof i18n.dir === "function" ? i18n.dir() === "rtl" : I18nManager.isRTL;

  const tabs: TabItem[] = [
    { name: "dashboard", title: t("navigation.home"), icon: "home" },
    { name: "schedule", title: t("navigation.sessions"), icon: "sessions" },
    { name: "attendance", title: t("navigation.checkIn"), icon: "location" },
    { name: "profile", title: t("navigation.profile"), icon: "profile" },
  ];

  const orderedTabs = isRTL ? [...tabs].reverse() : tabs;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: false, // هنرسم label بإيدنا
        tabBarStyle: {
          ...styles.tabBar,
          height: 50,
          paddingTop: 2,
          paddingBottom: 0,
          paddingHorizontal: 8,
        },
        tabBarItemStyle: styles.tabItem,
      }}
    >
      {orderedTabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabContent
                focused={focused}
                label={tab.title}
                icon={tab.icon}
                isRTL={isRTL}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

function TabContent({
  focused,
  label,
  icon,
  isRTL,
}: {
  focused: boolean;
  label: string;
  icon: TabKey;
  isRTL: boolean;
}) {
  const activeColor = "#2F66F3";
  const inactiveColor = "#0007";

  const iconNames: Record<
    TabKey,
    {
      active: keyof typeof Ionicons.glyphMap;
      inactive: keyof typeof Ionicons.glyphMap;
    }
  > = {
    home: { active: "home", inactive: "home-outline" },
    sessions: { active: "calendar", inactive: "calendar-outline" },
    location: { active: "walk", inactive: "walk-outline" },
    profile: { active: "person", inactive: "person-outline" },
  };

  return (
    <View style={styles.tabContent}>
      {focused && <View style={styles.activeIndicator} />}

      <Ionicons
        name={focused ? iconNames[icon].active : iconNames[icon].inactive}
        size={22}
        color={focused ? activeColor : inactiveColor}
      />

      <Text
        numberOfLines={2}
        style={[
          styles.label,
          {
            color: focused ? activeColor : inactiveColor,
            textAlign: "center",
            writingDirection: isRTL ? "rtl" : "ltr",
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 10,
    // borderWidth: 12,
    borderRadius: 90,
    backgroundColor: "#a8cbff38",

    // Shadow قريب من الصورة
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 10,

    overflow: "hidden", // عشان يخفي أي حاجة بتطلع برا الحدود (زي الظل لما يكون كبير)
  },

  tabItem: {
    justifyContent: "center",
    alignItems: "center",
  },

  tabContent: {
    width: 70,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 8,
    position: "relative",
  },

  activeIndicator: {
    position: "absolute",
    top: 0,
    width: 54,
    height: 4,
    backgroundColor: "#1A5CFF",
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },

  label: {
    marginTop: 2,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "500",
    maxWidth: 60,
    includeFontPadding: false,
  },
});
