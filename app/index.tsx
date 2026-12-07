import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export default function Index() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();
  if (loading) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator size="large" color={colors.accent} /></View>;
  return <Redirect href={user?.emailVerified ? "/(tabs)/home" : user ? "/verify-email" : "/login"} />;
}
