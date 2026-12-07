import React, { useState } from "react";
import { Alert, ScrollView } from "react-native";
import { router } from "expo-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Button, Field, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

export default function ForgotPassword() {
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!email.trim()) return Alert.alert("Enter email", "Enter your account email.");
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert("Check your email", "Password reset instructions have been sent.");
    } catch (error) {
      Alert.alert("Could not send email", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <Heading title="Reset password" subtitle="Enter your email and we will send you a reset link." />
    <Field placeholder="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    <Button title="Send reset link" onPress={send} loading={busy} />
    <Button title="Back to login" onPress={() => router.back()} secondary />
  </ScrollView>;
}
