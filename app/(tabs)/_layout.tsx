import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/context/ThemeContext";

export default function TabLayout() {
  const { colors } = useTheme();
  return <Tabs screenOptions={{
    headerShown: false, tabBarActiveTintColor: colors.accent, tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { minHeight: 65, paddingTop: 8, paddingBottom: 8, backgroundColor: colors.card, borderTopColor: colors.line },
    tabBarLabelStyle: { fontSize: 11, fontWeight: "700" }
  }}>
    <Tabs.Screen name="home" options={{ title: "Home", tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={typeof color === "string" ? color : colors.muted} size={typeof size === "number" ? size : 24} /> }} />
    <Tabs.Screen name="services" options={{ title: "Services", tabBarIcon: ({ color, size }) => <Ionicons name="briefcase-outline" color={typeof color === "string" ? color : colors.muted} size={typeof size === "number" ? size : 24} /> }} />
    <Tabs.Screen name="messages" options={{ title: "Messages", tabBarIcon: ({ color, size }) => <Ionicons name="chatbubble-ellipses-outline" color={typeof color === "string" ? color : colors.muted} size={typeof size === "number" ? size : 24} /> }} />
    <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={typeof color === "string" ? color : colors.muted} size={typeof size === "number" ? size : 24} /> }} />
  </Tabs>;
}
