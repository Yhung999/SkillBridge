import React, { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { updateProfile } from "firebase/auth";
import { deleteObject, ref as storageRef } from "firebase/storage";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { db, storage } from "@/lib/firebase";
import { uploadLocalFile } from "@/lib/uploads";
import { Button, Field, Heading, styles } from "@/components/UI";
import { ACCENT_OPTIONS, type AccentId, type ThemeMode, useTheme } from "@/context/ThemeContext";

export default function Profile() {
  const { user, signOut } = useAuth();
  const { colors, mode, accent, setMode, setAccent } = useTheme();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<"job_seeker" | "recruiter">("job_seeker");

  const load = async () => {
    if (!user) return;
    try {
      const profile = await getDoc(doc(db, "profiles", user.uid));
      const data = profile.data();
      if (data) {
        setName(data.full_name || "");
        setBio(data.bio || "");
        setSkills(Array.isArray(data.skills) ? data.skills.join(", ") : "");
        setAvatarUrl(data.avatar_url || user.photoURL || null);
        setAvatarPath(data.avatar_path || null);
        setAccountType(data.account_type === "recruiter" ? "recruiter" : "job_seeker");
      } else {
        setName(user.displayName || "");
        setAvatarUrl(user.photoURL);
      }
    } catch (error) {
      Alert.alert("Could not load profile", error instanceof Error ? error.message : "Please try again.");
    }
  };
  useEffect(() => { load(); }, [user?.uid]);

  const changePhoto = async () => {
    if (!user) return Alert.alert("Sign in required", "Log in before changing your photo.");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8
    });
    if (result.canceled) return;
    const image = result.assets[0];
    if (!image) return;
    if (image.fileSize && image.fileSize >= 5 * 1024 * 1024) {
      return Alert.alert("Image is too large", "Choose an image smaller than 5 MB.");
    }

    setUploadingPhoto(true);
    try {
      const contentType = image.mimeType || "image/jpeg";
      const extension = contentType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
      const path = `profile-images/${user.uid}/avatar_${Date.now()}.${extension}`;
      const url = await uploadLocalFile(image.uri, path, contentType);
      await setDoc(doc(db, "profiles", user.uid), { avatar_url: url, avatar_path: path }, { merge: true });
      await updateProfile(user, { photoURL: url });
      setAvatarUrl(url);
      const previousPath = avatarPath;
      setAvatarPath(path);
      if (previousPath) {
        await deleteObject(storageRef(storage, previousPath)).catch(error => {
          console.warn("Could not remove the previous profile photo", error);
        });
      }
    } catch (error) {
      Alert.alert("Could not update photo", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const copyUserId = async () => {
    if (!user) return;
    await Clipboard.setStringAsync(user.uid);
    Alert.alert("ID copied", "Share this ID so other students can find you.");
  };

  const save = async () => {
    if (!user) return Alert.alert("Sign in required", "Log in before updating your profile.");
    if (!name.trim()) return Alert.alert("Missing name", "Enter your full name.");
    setBusy(true);
    try {
      await updateProfile(user, { displayName: name.trim() });
      await setDoc(doc(db, "profiles", user.uid), {
        full_name: name.trim(),
        email: user.email,
        bio: bio.trim(),
        skills: skills.split(",").map(s => s.trim()).filter(Boolean),
        account_type: accountType
      }, { merge: true });
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (error) {
      Alert.alert("Could not save profile", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const changeMode = async (nextMode: ThemeMode) => {
    try {
      await setMode(nextMode);
    } catch (error) {
      Alert.alert("Could not save appearance", error instanceof Error ? error.message : "Please try again.");
    }
  };
  const changeAccent = async (nextAccent: AccentId) => {
    try {
      await setAccent(nextAccent);
    } catch (error) {
      Alert.alert("Could not save color", error instanceof Error ? error.message : "Please try again.");
    }
  };

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <Heading title="My profile" subtitle="A little about you helps people know who they’re working with." />
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, alignItems: "center", paddingVertical: 24 }]}>
      <Pressable onPress={changePhoto} disabled={uploadingPhoto} accessibilityRole="button">
        <Image
          source={avatarUrl ? { uri: avatarUrl } : undefined}
          style={{ width: 100, height: 100, borderRadius: 50, backgroundColor: colors.accentSoft }}
        />
        {!avatarUrl && <View style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 38, fontWeight: "900", color: colors.accent }}>{(name || "S").charAt(0).toUpperCase()}</Text>
        </View>}
      </Pressable>
      <Pressable onPress={changePhoto} disabled={uploadingPhoto} style={{ padding: 10 }}>
        <Text style={{ color: colors.accent, fontWeight: "800" }}>{uploadingPhoto ? "Uploading photo…" : "Change profile photo"}</Text>
      </Pressable>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{user?.emailVerified ? "Email verified" : "Email not verified"}</Text>
    </View>
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, paddingVertical: 14 }]}>
      <Text style={[styles.label, { color: colors.muted }]}>Your SkillBridge ID</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text selectable style={{ flex: 1, color: colors.ink, fontWeight: "700" }}>{user?.uid}</Text>
        <Pressable onPress={copyUserId} style={{ backgroundColor: colors.accentSoft, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 13 }}>
          <Text style={{ color: colors.accent, fontWeight: "800" }}>Copy</Text>
        </Pressable>
      </View>
    </View>
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Text style={{ color: colors.ink, fontSize: 17, fontWeight: "800" }}>Account type</Text>
      <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 14 }}>
        Choose whether you are offering skills or recruiting talent.
      </Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {([
          ["job_seeker", "Looking for opportunities"],
          ["recruiter", "Recruiter"]
        ] as const).map(([value, label]) => {
          const selected = accountType === value;
          return <Pressable
            key={value}
            onPress={() => setAccountType(value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 13, borderWidth: 1, alignItems: "center", backgroundColor: selected ? colors.accentSoft : colors.input, borderColor: selected ? colors.accent : colors.line }}
          >
            <Text style={{ color: selected ? colors.accent : colors.ink, fontWeight: "700", textAlign: "center" }}>{label}</Text>
          </Pressable>;
        })}
      </View>
    </View>
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Text style={{ color: colors.ink, fontSize: 17, fontWeight: "800" }}>Appearance</Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 4, marginBottom: 16 }}>Choose a light or dark look, then pick your accent color.</Text>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 18 }}>
        {(["light", "dark"] as const).map(option => {
          const selected = mode === option;
          return <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => { void changeMode(option); }}
            style={{ flex: 1, paddingVertical: 12, borderRadius: 13, borderWidth: 1, alignItems: "center", backgroundColor: selected ? colors.accentSoft : colors.input, borderColor: selected ? colors.accent : colors.line }}
          >
            <Text style={{ color: selected ? colors.accent : colors.ink, fontWeight: "700" }}>{option === "light" ? "Light" : "Dark"}</Text>
          </Pressable>;
        })}
      </View>
      <Text style={[styles.label, { color: colors.muted, marginBottom: 10 }]}>Accent color</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {ACCENT_OPTIONS.map(option => {
          const selected = accent === option.id;
          return <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={`${option.label} accent color`}
            accessibilityState={{ checked: selected }}
            onPress={() => { void changeAccent(option.id); }}
            style={{ flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 20, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 11, backgroundColor: selected ? colors.accentSoft : colors.card, borderColor: selected ? colors.accent : colors.line }}
          >
            <View style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: option.color }} />
            <Text style={{ color: selected ? colors.accent : colors.ink, fontSize: 12, fontWeight: "700" }}>{option.label}</Text>
          </Pressable>;
        })}
      </View>
    </View>
    <Text style={[styles.label, { color: colors.muted }]}>Full name</Text><Field value={name} onChangeText={setName} placeholder="Your full name" />
    <Text style={[styles.label, { color: colors.muted }]}>Email</Text><Field value={user?.email || ""} editable={false} />
    <Text style={[styles.label, { color: colors.muted }]}>About me</Text><Field value={bio} onChangeText={setBio} placeholder="Write a short introduction" multiline />
    <Text style={[styles.label, { color: colors.muted }]}>Skills (separate with commas)</Text><Field value={skills} onChangeText={setSkills} placeholder="React, UI/UX, Graphic design" />
    <Button title="Save profile" onPress={save} loading={busy || uploadingPhoto} />
    <View style={{ height: 12 }} />
    <Button title="Log out" onPress={async () => { await signOut(); }} secondary />
  </ScrollView>;
}
