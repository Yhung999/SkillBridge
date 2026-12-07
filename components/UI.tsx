import React from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";

export function Field(props: TextInputProps) {
  const { colors } = useTheme();
  const { style, ...inputProps } = props;
  return <TextInput placeholderTextColor={colors.muted} style={[styles.field, { backgroundColor: colors.input, color: colors.ink }, props.multiline && { minHeight: 100, textAlignVertical: "top" }, style]} {...inputProps} />;
}

export function Avatar({ uri, name, size = 48 }: { uri?: string | null; name?: string | null; size?: number }) {
  const { colors } = useTheme();
  return <View style={{
    width: size, height: size, borderRadius: size / 2, overflow: "hidden",
    backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center"
  }}>
    {uri
      ? <Image source={{ uri }} style={{ width: size, height: size }} />
      : <Text style={{ color: colors.accent, fontSize: size * 0.42, fontWeight: "800" }}>{name?.trim().charAt(0).toUpperCase() || "S"}</Text>}
  </View>;
}

export function Button({ title, onPress, loading, secondary }: {
  title: string; onPress: () => void; loading?: boolean; secondary?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={loading} style={[styles.button, { backgroundColor: secondary ? colors.card : colors.accent, borderColor: colors.line }, secondary && styles.secondary]}>
      {loading ? <ActivityIndicator color={secondary ? colors.ink : colors.accentContrast} /> :
        <Text style={[styles.buttonText, { color: secondary ? colors.ink : colors.accentContrast }]}>{title}</Text>}
    </Pressable>
  );
}

export function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  const { colors } = useTheme();
  return <View style={{ marginBottom: 20 }}>
    <Text style={[styles.heading, { color: colors.ink }]}>{title}</Text>
    {!!subtitle && <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>}
  </View>;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, width: "100%", maxWidth: 640, alignSelf: "center" },
  content: { width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 36 },
  heading: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, marginTop: 6, lineHeight: 22 },
  field: { borderRadius: 16, paddingHorizontal: 17, paddingVertical: 16, fontSize: 15, marginBottom: 13 },
  button: { borderRadius: 16, borderWidth: 1, padding: 17, alignItems: "center", justifyContent: "center", minHeight: 54 },
  secondary: {},
  buttonText: { fontWeight: "800", fontSize: 16 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 12 },
  label: { fontSize: 13, marginBottom: 7, fontWeight: "600" }
});
