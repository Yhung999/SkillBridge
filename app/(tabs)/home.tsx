import React, { useEffect, useState } from "react";
import { Alert, ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { collection, doc, getDoc, getDocs, limit, orderBy, query as firestoreQuery } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Field, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

type Service = { id: string; title: string; description?: string; category?: string; price: number; user_id: string; full_name?: string };

export default function Home() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [items, setItems] = useState<Service[]>([]);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("Student");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) { setItems([]); setLoading(false); return; }
    setLoading(true);
    try {
      const [profile, services] = await Promise.all([
        getDoc(doc(db, "profiles", user.uid)),
        getDocs(firestoreQuery(collection(db, "services"), orderBy("created_at", "desc"), limit(30)))
      ]);
      const fullName = profile.data()?.full_name;
      if (typeof fullName === "string" && fullName) setName(fullName.split(" ")[0]);
      setItems(services.docs.map(service => ({ id: service.id, ...service.data() } as Service)));
    } catch (error) {
      Alert.alert("Could not load home", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [user?.uid]);

  const filtered = items.filter(x => `${x.title} ${x.category || ""} ${x.description || ""}`.toLowerCase().includes(query.toLowerCase()));

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <Text style={{ color: colors.accent, fontWeight: "800", letterSpacing: 1.2 }}>SKILLBRIDGE</Text>
    <Text style={{ fontSize: 27, fontWeight: "900", color: colors.ink, marginTop: 8 }}>Hello, {name} 👋</Text>
    <Text style={{ color: colors.muted, marginTop: 5, marginBottom: 20 }}>Find talented students and useful services.</Text>
    <Field placeholder="Search skills or services" value={query} onChangeText={setQuery} />
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "800", color: colors.ink }}>Recent services</Text>
      <Pressable onPress={() => router.push("/(tabs)/services")}><Text style={{ color: colors.accent, fontWeight: "700" }}>See all</Text></Pressable>
    </View>
    {loading ? <ActivityIndicator color={colors.accent} /> : filtered.length === 0 ? <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}><Text style={{ color: colors.muted }}>No services found yet. Be the first to post one.</Text></View> :
      filtered.map(item => <Pressable key={item.id} onPress={() => router.push({ pathname: "/service/[id]", params: { id: item.id } })} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Text style={{ fontSize: 17, fontWeight: "800", color: colors.ink }}>{item.title}</Text>
        <Text style={{ color: colors.muted, marginTop: 5 }}>{item.category || "General"} · {item.full_name || "Student"}</Text>
        {!!item.description && <Text numberOfLines={2} style={{ color: colors.muted, marginTop: 8 }}>{item.description}</Text>}
        <Text style={{ fontWeight: "900", color: colors.accent, marginTop: 12 }}>{Number(item.price) > 0 ? `₦${Number(item.price).toLocaleString()}` : "Price negotiable"}</Text>
      </Pressable>)}
  </ScrollView>;
}
