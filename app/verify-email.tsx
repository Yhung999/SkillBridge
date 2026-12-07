import React, { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { reload, sendEmailVerification } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Button, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

export default function VerifyEmail() {
  const { user, signOut } = useAuth();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  const checkVerification = async () => {
    if (!user) return router.replace("/login");
    setBusy(true);
    try {
      await reload(user);
      await auth.currentUser?.getIdToken(true);
      const verifiedUser = auth.currentUser;
      if (!verifiedUser?.emailVerified) {
        Alert.alert("Not verified yet", "Open the verification link in your email, then try again.");
        return;
      }

      const profileRef = doc(db, "profiles", verifiedUser.uid);
      const profile = await getDoc(profileRef);
      if (!profile.exists()) {
        await setDoc(profileRef, {
          full_name: verifiedUser.displayName || "",
          email: verifiedUser.email,
          bio: "",
          skills: [],
          account_type: "job_seeker",
          created_at: new Date()
        });
      }
      router.replace("/(tabs)/home");
    } catch (error) {
      Alert.alert("Could not verify email", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!user) return router.replace("/login");
    setBusy(true);
    try {
      await sendEmailVerification(user);
      Alert.alert("Email sent", "Check your inbox, including the spam folder.");
    } catch (error) {
      Alert.alert("Could not send email", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={[styles.content, { flexGrow: 1, justifyContent: "center" }]}>
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, padding: 24, borderRadius: 24 }]}>
      <Text style={{ color: colors.accent, fontSize: 13, fontWeight: "800", letterSpacing: 1 }}>ONE QUICK STEP</Text>
      <Heading title="Check your email" subtitle={`We sent a verification link to ${user?.email || "your email address"}.`} />
      <Button title="I've verified my email" onPress={checkVerification} loading={busy} />
      <View style={{ height: 10 }} />
      <Button title="Resend verification email" onPress={resend} secondary />
      <Text style={{ color: colors.muted, textAlign: "center", marginTop: 16, lineHeight: 21 }}>
        You’ll be able to browse and message after your email is verified.
      </Text>
    </View>
    <Button title="Use a different account" onPress={async () => { await signOut(); router.replace("/login"); }} secondary />
  </ScrollView>;
}
