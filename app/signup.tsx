import React, { useState } from "react";
import { Alert, ScrollView, Text, Pressable, View } from "react-native";
import { Link, router } from "expo-router";
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Button, Field, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

const SKILLS = ["Finance", "Healthcare", "Engineering", "UI/UX", "Development", "Writing", "Design"];

export default function Signup() {
  const { colors } = useTheme();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const toggle = (skill: string) => setSkills(old => old.includes(skill) ? old.filter(x => x !== skill) : [...old, skill]);

  const signup = async () => {
    if (!name.trim() || !email.trim() || !password) return Alert.alert("Missing details", "Complete your name, email and password.");
    if (password.length < 6) return Alert.alert("Password too short", "Use at least 6 characters.");
    if (password !== confirm) return Alert.alert("Passwords do not match", "Check your passwords.");
    setBusy(true);
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      await updateProfile(credential.user, { displayName: name.trim() });
      await setDoc(doc(db, "profiles", credential.user.uid), {
        full_name: name.trim(),
        email: credential.user.email,
        bio: "",
        skills,
        account_type: "job_seeker",
        created_at: new Date()
      });
      await sendEmailVerification(credential.user);
      router.replace("/verify-email");
    } catch (error) {
      const currentUser = auth.currentUser;
      if (currentUser && !currentUser.emailVerified) {
        Alert.alert(
          "Account created, but email setup failed",
          error instanceof Error ? error.message : "You can resend the verification email from the next screen.",
          [{ text: "Continue", onPress: () => router.replace("/verify-email") }]
        );
      } else {
        Alert.alert("Signup failed", error instanceof Error ? error.message : "Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <Heading title="Create your account" subtitle="It takes a minute, and your next opportunity is waiting." />
    <Field placeholder="Full name" value={name} onChangeText={setName} />
    <Field placeholder="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    <Field placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
    <Field placeholder="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry />
    <Text style={{ fontSize: 17, fontWeight: "800", color: colors.ink, marginTop: 8, marginBottom: 12 }}>What skills interest you?</Text>
    <ViewWrap>
      {SKILLS.map(skill => <Pressable key={skill} onPress={() => toggle(skill)} style={{ borderRadius: 30, paddingVertical: 11, paddingHorizontal: 16, borderWidth: 1, borderColor: skills.includes(skill) ? colors.accent : colors.line, backgroundColor: skills.includes(skill) ? colors.accentSoft : colors.card, marginRight: 8, marginBottom: 9 }}>
        <Text style={{ fontWeight: "700", color: skills.includes(skill) ? colors.accent : colors.ink }}>{skill}</Text>
      </Pressable>)}
    </ViewWrap>
    <Button title="Create account" onPress={signup} loading={busy} />
    <Text style={{ textAlign: "center", color: colors.muted, marginTop: 22 }}>Already have an account? <Link href="/login" style={{ color: colors.accent, fontWeight: "800" }}>Log in</Link></Text>
  </ScrollView>;
}
function ViewWrap({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 18 }}>{children}</View>;
}
