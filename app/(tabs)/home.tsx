import React, { useEffect, useState } from "react";
import { Alert, ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { collection, doc, getDoc, getDocs, limit, orderBy, query as firestoreQuery, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Field, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

type Service = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  price: number;
  user_id: string;
  full_name?: string;
  location?: string;
  job_type?: string;
  level?: string;
};

const CATEGORIES = [
  { label: "Finance", icon: "cash-outline", color: "#E8F2FF" },
  { label: "Healthcare", icon: "medkit-outline", color: "#EAE8FF" },
  { label: "Engineering", icon: "cog-outline", color: "#DAF5DD" },
  { label: "UI/UX", icon: "phone-portrait-outline", color: "#FFF0C9" },
  { label: "Development", icon: "code-slash-outline", color: "#F9D8E6" },
  { label: "See more", icon: "ellipsis-horizontal", color: "#EDF0F3" }
] as const;

export default function Home() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [items, setItems] = useState<Service[]>([]);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("Student");
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const load = async () => {
    if (!user) { setItems([]); setLoading(false); return; }
    setLoading(true);
    try {
      const [profile, services] = await Promise.all([
        getDoc(doc(db, "profiles", user.uid)),
        getDocs(firestoreQuery(collection(db, "services"), orderBy("created_at", "desc"), limit(30)))
      ]);
      const profileData = profile.data();
      const fullName = profileData?.full_name;
      if (typeof fullName === "string" && fullName) setName(fullName.split(" ")[0]);
      setSavedIds(Array.isArray(profileData?.saved_services) ? profileData.saved_services : []);
      setItems(services.docs.map(service => ({ id: service.id, ...service.data() } as Service)));
    } catch (error) {
      Alert.alert("Could not load home", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [user?.uid]);

  const filtered = items.filter(item => {
    const matchesSearch = `${item.title} ${item.category || ""} ${item.description || ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = !selectedCategory ||
      selectedCategory === "See more" ||
      (item.category || "").toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const toggleSaved = async (serviceId: string) => {
    if (!user) return;
    const next = savedIds.includes(serviceId)
      ? savedIds.filter(id => id !== serviceId)
      : [...savedIds, serviceId];
    setSavedIds(next);
    try {
      await setDoc(doc(db, "profiles", user.uid), { saved_services: next }, { merge: true });
    } catch (error) {
      setSavedIds(savedIds);
      Alert.alert("Could not save", error instanceof Error ? error.message : "Please try again.");
    }
  };

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
      <Text style={{ fontSize: 21, fontWeight: "900", color: colors.ink }}>Welcome, {name}!</Text>
      <Pressable
        onPress={() => router.push("/(tabs)/messages")}
        accessibilityRole="button"
        accessibilityLabel="Open messages"
        style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }}
      >
        <Ionicons name="notifications-outline" size={21} color={colors.ink} />
      </Pressable>
    </View>
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 15, marginBottom: 20, paddingHorizontal: 13 }}>
      <Ionicons name="search-outline" size={20} color={colors.muted} />
      <Field
        placeholder="Find your dream opportunity"
        value={query}
        onChangeText={setQuery}
        style={{ flex: 1, marginBottom: 0, backgroundColor: "transparent", borderRadius: 0, paddingVertical: 15, paddingHorizontal: 10 }}
      />
    </View>

    <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "900", marginBottom: 12 }}>Browse by categories</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 18 }}>
      {CATEGORIES.map(category => {
        const selected = selectedCategory === category.label;
        return <Pressable
          key={category.label}
          onPress={() => {
            if (category.label === "See more") {
              router.push("/(tabs)/services");
            } else {
              setSelectedCategory(selected ? "" : category.label);
            }
          }}
          style={{ width: "31%", aspectRatio: 1.08, marginHorizontal: "1.16%", marginBottom: 8, borderRadius: 18, padding: 10, backgroundColor: selected ? colors.accentSoft : category.color, borderWidth: selected ? 1 : 0, borderColor: colors.accent, justifyContent: "space-between" }}
        >
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.9)", alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={category.icon as never} size={17} color="#171820" />
          </View>
          <Text style={{ color: "#171820", fontWeight: "800", fontSize: 12 }}>{category.label}</Text>
        </Pressable>;
      })}
    </View>

    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "900", flex: 1 }}>Popular categories</Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
      {["Operations", "UI Designer", "Cybersecurity", "Product"].map(label =>
        <Pressable
          key={label}
          onPress={() => setQuery(label)}
          style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, marginRight: 8 }}
        >
          <Text style={{ color: colors.ink, fontSize: 12, fontWeight: "700" }}>{label}</Text>
        </Pressable>
      )}
    </ScrollView>

    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <Text style={{ fontSize: 19, fontWeight: "900", color: colors.ink }}>Recent opportunities</Text>
      <Pressable onPress={() => router.push("/(tabs)/services")}><Text style={{ color: colors.accent, fontWeight: "700" }}>See all</Text></Pressable>
    </View>
    {loading ? <ActivityIndicator color={colors.accent} /> : filtered.length === 0 ? <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}><Text style={{ color: colors.muted }}>No opportunities found. Try another search or category.</Text></View> :
      filtered.map(item => <Pressable key={item.id} onPress={() => router.push({ pathname: "/service/[id]", params: { id: item.id } })} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
            <Ionicons name="briefcase-outline" size={22} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "900", color: colors.ink }}>{item.title}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>{item.full_name || "Student"}</Text>
          </View>
          <Pressable
            onPress={() => toggleSaved(item.id)}
            accessibilityRole="button"
            accessibilityLabel={savedIds.includes(item.id) ? "Remove bookmark" : "Bookmark opportunity"}
            style={{ padding: 6 }}
          >
            <Ionicons name={savedIds.includes(item.id) ? "bookmark" : "bookmark-outline"} size={20} color={colors.ink} />
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 14 }}>
          <Text style={{ color: colors.muted, backgroundColor: colors.input, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6, fontSize: 11 }}>{item.level || "All levels"}</Text>
          <Text style={{ color: colors.muted, backgroundColor: colors.input, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6, fontSize: 11 }}>{item.job_type || "Flexible"}</Text>
          <Text style={{ color: colors.accent, backgroundColor: colors.accentSoft, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6, fontSize: 11, fontWeight: "800" }}>{Number(item.price) > 0 ? `₦${Number(item.price).toLocaleString()}` : "Negotiable"}</Text>
        </View>
      </Pressable>)}
  </ScrollView>;
}
