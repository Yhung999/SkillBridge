import React, { useEffect, useState } from "react";
import { Alert, ScrollView, Text, Pressable, View, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { addDoc, collection, getDocs, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

type Service = { id: string; title: string; description?: string; category?: string; price: number; user_id: string; full_name?: string; location?: string; job_type?: string; level?: string };

export default function Services() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [items, setItems] = useState<Service[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("Remote");
  const [level, setLevel] = useState("Entry level");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const load = async () => {
    if (!user) { setItems([]); setLoading(false); return; }
    setLoading(true);
    try {
      const result = await getDocs(query(collection(db, "services"), orderBy("created_at", "desc")));
      setItems(result.docs.map(service => ({ id: service.id, ...service.data() } as Service)));
    } catch (error) {
      Alert.alert("Could not load services", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [user?.uid]);

  const post = async () => {
    if (!title.trim() || !description.trim()) return Alert.alert("Missing details", "Add a title and description.");
    if (!user) return Alert.alert("Sign in required", "Log in before posting a service.");
    const amount = price.trim() ? Number(price) : 0;
    if (!Number.isFinite(amount) || amount < 0) return Alert.alert("Invalid price", "Enter a valid non-negative price.");

    setPosting(true);
    try {
      await addDoc(collection(db, "services"), {
        user_id: user.uid,
        full_name: user.displayName || "Student",
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        price: amount,
        location: location.trim(),
        job_type: jobType,
        level: level,
        created_at: serverTimestamp()
      });
      setTitle(""); setDescription(""); setCategory(""); setPrice(""); setLocation(""); setJobType("Remote"); setLevel("Entry level"); setShowForm(false);
      await load();
    } catch (error) {
      Alert.alert("Could not post", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setPosting(false);
    }
  };

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <Heading title="Services" subtitle="Discover what other students can help you with." />
    <Pressable
      accessibilityRole="button"
      onPress={() => setShowForm(!showForm)}
      style={{ backgroundColor: colors.accent, borderRadius: 18, paddingVertical: 17, paddingHorizontal: 18, marginBottom: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
    >
      <View>
        <Text style={{ color: colors.accentContrast, fontWeight: "800", fontSize: 16 }}>{showForm ? "Close posting form" : "Post a service"}</Text>
        <Text style={{ color: colors.accentContrast, opacity: 0.8, marginTop: 3 }}>{showForm ? "Return to service listings" : "Share your skills with other students"}</Text>
      </View>
      <Text style={{ color: colors.accentContrast, fontSize: 28, lineHeight: 30, fontWeight: "500" }}>{showForm ? "×" : "+"}</Text>
    </Pressable>
    {showForm && <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Text style={{ fontWeight: "800", fontSize: 18, marginBottom: 12, color: colors.ink }}>Post a service</Text>
      <Field placeholder="Service title" value={title} onChangeText={setTitle} />
      <Field placeholder="Description" value={description} onChangeText={setDescription} multiline />
      <Field placeholder="Category e.g. Design" value={category} onChangeText={setCategory} />
      <Field placeholder="Location e.g. Lagos or Remote" value={location} onChangeText={setLocation} />
      <Text style={[styles.label, { color: colors.muted }]}>Job type</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 13 }}>
        {["Remote", "On-site", "Hybrid", "Freelance"].map(option => {
          const selected = jobType === option;
          return <Pressable key={option} onPress={() => setJobType(option)} style={{ borderRadius: 18, borderWidth: 1, borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accentSoft : colors.input, paddingVertical: 8, paddingHorizontal: 12 }}>
            <Text style={{ color: selected ? colors.accent : colors.ink, fontWeight: "700", fontSize: 12 }}>{option}</Text>
          </Pressable>;
        })}
      </View>
      <Text style={[styles.label, { color: colors.muted }]}>Experience level</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 13 }}>
        {["Entry level", "Intermediate", "Senior"].map(option => {
          const selected = level === option;
          return <Pressable key={option} onPress={() => setLevel(option)} style={{ borderRadius: 18, borderWidth: 1, borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accentSoft : colors.input, paddingVertical: 8, paddingHorizontal: 12 }}>
            <Text style={{ color: selected ? colors.accent : colors.ink, fontWeight: "700", fontSize: 12 }}>{option}</Text>
          </Pressable>;
        })}
      </View>
      <Field placeholder="Price in Naira (optional)" value={price} onChangeText={setPrice} keyboardType="numeric" />
      <Button title="Publish service" onPress={post} loading={posting} />
    </View>}
    {loading ? <ActivityIndicator color={colors.accent} /> : items.map(item => <Pressable key={item.id} onPress={() => router.push({ pathname: "/service/[id]", params: { id: item.id } })} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Text style={{ fontWeight: "800", fontSize: 17, color: colors.ink }}>{item.title}</Text>
      <Text style={{ color: colors.muted, marginTop: 5 }}>{item.category || "General"} · {item.full_name || "Student"}</Text>
      <Text numberOfLines={3} style={{ color: colors.muted, marginTop: 8 }}>{item.description}</Text>
      <Text style={{ fontWeight: "900", color: colors.accent, marginTop: 12 }}>{Number(item.price) > 0 ? `₦${Number(item.price).toLocaleString()}` : "Price negotiable"}</Text>
    </Pressable>)}
  </ScrollView>;
}
