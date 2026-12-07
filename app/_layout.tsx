import React, { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { AuthProvider } from "@/context/AuthContext";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";

function AppStack() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const route = String(segments[0] || "");
    const publicRoutes = ["login", "signup", "forgot-password", "verify-email"];
    if (!user && !publicRoutes.includes(route || "")) {
      router.replace("/login");
    } else if (user && !user.emailVerified && route !== "verify-email" && route !== "signup" && route !== "login") {
      router.replace("/verify-email");
    } else if (user?.emailVerified && route === "verify-email") {
      router.replace("/(tabs)/home");
    }
  }, [loading, router, segments, user]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}

function ThemedApp() {
  const { colors, mode } = useTheme();
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "bottom"]}>
        <AuthProvider>
          <StatusBar style={mode === "dark" ? "light" : "dark"} />
          <AppStack />
        </AuthProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
