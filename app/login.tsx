import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, Pressable, View } from "react-native";
import { Link, router } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button, Field, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

export default function Login() {
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const login = async () => {
    if (!email.trim() || !password) return Alert.alert("Missing details", "Enter your email and password.");
    setBusy(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace(credential.user.emailVerified ? "/(tabs)/home" : "/verify-email");
    } catch (error) {
      Alert.alert("Login failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.screen, { backgroundColor: colors.bg }]}>
    <ScrollView contentContainerStyle={[styles.content, { flexGrow: 1, justifyContent: "center", paddingVertical: 36 }]}>
      <View style={{ alignItems: "center", marginBottom: 28 }}>
        <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
          <Text style={{ color: colors.accent, fontSize: 26, fontWeight: "900" }}>S</Text>
        </View>
        <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "900", letterSpacing: 2 }}>SKILLBRIDGE</Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, padding: 22, borderRadius: 24 }]}>
        <Heading title="Welcome back" subtitle="Log in to find skills, services and opportunities." />
        <Field placeholder="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <Button title="Log in" onPress={login} loading={busy} />
        <Pressable onPress={() => router.push("/forgot-password")}><Text style={{ color: colors.accent, textAlign: "right", marginTop: 16, fontWeight: "700" }}>Forgot password?</Text></Pressable>
      </View>
      <Text style={{ textAlign: "center", color: colors.muted, marginTop: 24 }}>New to SkillBridge? <Link href="/signup" style={{ color: colors.accent, fontWeight: "800" }}>Create account</Link></Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}
