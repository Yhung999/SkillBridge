import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

type ServiceDetail = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number;
  user_id: string;
  full_name?: string;
  location?: string;
  job_type?: string;
  level?: string;
};

export default function ServiceDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [item, setItem] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<Array<{ id: string; rating: number; comment: string; reviewer_name?: string }>>([]);
  const [rating, setRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [ownReview, setOwnReview] = useState(false);
  const [saved, setSaved] = useState(false);
  const [applying, setApplying] = useState(false);
  useEffect(() => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    getDoc(doc(db, "services", id)).then(service => {
      if (!service.exists()) {
        setItem(null);
        return;
      }
      setItem({ id: service.id, ...service.data() } as ServiceDetail);
    }).catch(error => {
      Alert.alert("Could not load service", error instanceof Error ? error.message : "Please try again.");
    }).finally(() => {
      setLoading(false);
    });
  }, [id]);

  useEffect(() => {
    if (!item) return;
    void getDocs(query(collection(db, "reviews"), where("service_id", "==", item.id)))
      .then(snapshot => {
        const loaded = snapshot.docs.map(review => ({ id: review.id, ...review.data() } as { id: string; rating: number; comment: string; reviewer_name?: string }));
        setReviews(loaded);
        setOwnReview(loaded.some(review => review.id.startsWith(`${user?.uid || ""}_`)));
      })
      .catch(error => console.warn("Could not load reviews", error));
  }, [item?.id, user?.uid]);

  useEffect(() => {
    if (!user || !item) return;
    void getDoc(doc(db, "profiles", user.uid))
      .then(profile => {
        const savedServices = profile.data()?.saved_services;
        setSaved(Array.isArray(savedServices) && savedServices.includes(item.id));
      })
      .catch(error => console.warn("Could not load saved opportunity", error));
  }, [item?.id, user?.uid]);

  const toggleSaved = async () => {
    if (!user || !item) return;
    try {
      const profileRef = doc(db, "profiles", user.uid);
      const profile = await getDoc(profileRef);
      const savedServices: string[] = Array.isArray(profile.data()?.saved_services)
        ? profile.data()!.saved_services
        : [];
      const next = saved
        ? savedServices.filter(id => id !== item.id)
        : [...savedServices.filter(id => id !== item.id), item.id];
      await setDoc(profileRef, { saved_services: next }, { merge: true });
      setSaved(!saved);
    } catch (error) {
      Alert.alert("Could not update bookmark", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const submitReview = async () => {
    if (!user || !item) return;
    if (item.user_id === user.uid) return Alert.alert("Your service", "You cannot review your own service.");
    if (rating === 0) return Alert.alert("Choose a rating", "Select between 1 and 5 stars.");
    if (!reviewComment.trim()) return Alert.alert("Write a review", "Add a short comment.");
    setReviewing(true);
    try {
      await setDoc(doc(db, "reviews", `${user.uid}_${item.id}`), {
        reviewer_id: user.uid,
        reviewer_name: user.displayName || "SkillBridge member",
        service_owner_id: item.user_id,
        service_id: item.id,
        rating,
        comment: reviewComment.trim(),
        created_at: serverTimestamp()
      });
      setReviews(old => [
        ...old.filter(review => review.id !== `${user.uid}_${item.id}`),
        { id: `${user.uid}_${item.id}`, rating, comment: reviewComment.trim(), reviewer_name: user.displayName || "SkillBridge member" }
      ]);
      setOwnReview(true);
      setReviewComment("");
      Alert.alert("Review submitted", "Thank you for reviewing this service.");
    } catch (error) {
      Alert.alert("Could not submit review", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setReviewing(false);
    }
  };

  const request = async () => {
    if (!user) return Alert.alert("Sign in required", "Log in before requesting a service.");
    if (!item || item.user_id === user.uid) return Alert.alert("Your service", "You cannot request your own service.");
    setApplying(true);
    try {
      const existing = await getDocs(query(
        collection(db, "job_requests"),
        where("requester_id", "==", user.uid),
        where("service_id", "==", item.id)
      ));
      if (!existing.empty) {
        Alert.alert("Already applied", "You have already requested this opportunity.");
        return;
      }
      await addDoc(collection(db, "job_requests"), {
        requester_id: user.uid,
        provider_id: item.user_id,
        service_id: item.id,
        description: `I am interested in your service: ${item.title}`,
        status: "pending",
        created_at: serverTimestamp()
      });
      Alert.alert("Request sent", "Your request has been sent to the service provider.");
    } catch (error) {
      Alert.alert("Request failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setApplying(false);
    }
  };
  const message = async () => {
    if (!user) return Alert.alert("Sign in required", "Log in before messaging a student.");
    if (!item || item.user_id === user.uid) return;
    router.push({ pathname: "/chat/[id]", params: { id: item.user_id, name: item.full_name || "Student" } });
  };

  if (loading) return <View style={[styles.screen, { backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" }]}><Text style={{ color: colors.ink }}>Loading service...</Text></View>;
  if (!item) return <View style={[styles.screen, { backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" }]}><Text style={{ color: colors.ink }}>Service not found.</Text></View>;
  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const descriptionLines = (item.description || "")
    .split(/\n+/)
    .map(line => line.replace(/^\s*[-•]\s*/, "").trim())
    .filter(Boolean);
  const descriptionItems = descriptionLines.length > 1
    ? descriptionLines
    : (item.description || "").split(/(?<=[.!?])\s+/).filter(Boolean);
  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 22 }}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", marginRight: 10 }}>
        <Ionicons name="arrow-back" size={23} color={colors.ink} />
      </Pressable>
      <View style={{ flex: 1 }} />
      <Pressable onPress={toggleSaved} accessibilityRole="button" accessibilityLabel={saved ? "Remove bookmark" : "Bookmark opportunity"} style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={21} color={colors.ink} />
      </Pressable>
    </View>

    <View style={{ alignItems: "center", marginBottom: 18 }}>
      <View style={{ width: 82, height: 82, borderRadius: 41, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
        <Ionicons name="cube-outline" size={38} color={colors.accent} />
      </View>
      <Text style={{ color: colors.ink, fontSize: 20, fontWeight: "900", textAlign: "center" }}>{item.title}</Text>
      <Text style={{ color: colors.muted, marginTop: 5, textAlign: "center" }}>{item.full_name || "Student"}</Text>
    </View>

    <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 18 }}>
      {[
        { icon: "briefcase-outline", label: "Type of work", value: item.job_type || "Flexible", color: "#F9D8E6" },
        { icon: "location-outline", label: "Location", value: item.location || "Not specified", color: "#FFE9A9" },
        { icon: "people-outline", label: "Level", value: item.level || "All levels", color: "#DDF3DE" },
        { icon: "cash-outline", label: "Compensation", value: Number(item.price) ? `₦${Number(item.price).toLocaleString()}` : "Negotiable", color: "#E7F1FD" }
      ].map(meta => <View key={meta.label} style={{ width: "48%", marginHorizontal: "1%", marginBottom: 8, borderRadius: 15, backgroundColor: meta.color, padding: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 7 }}>
          <Ionicons name={meta.icon as never} size={16} color="#171820" />
          <Text style={{ color: "#171820", fontSize: 11 }}>{meta.label}</Text>
        </View>
        <Text numberOfLines={1} style={{ color: "#171820", fontWeight: "900", fontSize: 12 }}>{meta.value}</Text>
      </View>)}
    </View>

    <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "900", marginBottom: 10 }}>Description</Text>
    <View style={{ marginBottom: 18 }}>
      {descriptionItems.map((line, index) => <View key={`${index}-${line}`} style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 11 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", marginRight: 10 }}>
          <Text style={{ color: colors.accent, fontWeight: "900", fontSize: 11 }}>{index + 1}</Text>
        </View>
        <Text style={{ color: colors.muted, flex: 1, lineHeight: 20, fontSize: 13 }}>{line}</Text>
      </View>)}
    </View>

    {item.user_id !== user?.uid && <View style={{ gap: 8 }}>
      <Pressable
        onPress={request}
        disabled={applying}
        style={{ height: 54, borderRadius: 17, backgroundColor: "#171820", alignItems: "center", justifyContent: "center", opacity: applying ? 0.7 : 1 }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 15 }}>{applying ? "Applying..." : "Apply now"}</Text>
      </Pressable>
      <Pressable onPress={message} style={{ height: 48, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: colors.ink, fontWeight: "800" }}>Message provider</Text>
      </Pressable>
    </View>}

    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, marginTop: 18 }]}>
      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: "800" }}>Reviews</Text>
      <Text style={{ color: colors.accent, fontWeight: "900", marginTop: 6 }}>
        {reviews.length ? `${averageRating.toFixed(1)} / 5 · ${reviews.length} review${reviews.length === 1 ? "" : "s"}` : "No reviews yet"}
      </Text>
      {reviews.map(review => <View key={review.id} style={{ borderTopWidth: 1, borderTopColor: colors.line, marginTop: 12, paddingTop: 12 }}>
        <Text style={{ color: colors.accent, fontWeight: "800" }}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</Text>
        <Text style={{ color: colors.ink, marginTop: 5, lineHeight: 20 }}>{review.comment}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>{review.reviewer_name || "SkillBridge member"}</Text>
      </View>)}
    </View>

    {item.user_id !== user?.uid && !ownReview && <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Text style={{ color: colors.ink, fontSize: 17, fontWeight: "800", marginBottom: 10 }}>Write a review</Text>
      <View style={{ flexDirection: "row", marginBottom: 8 }}>
        {[1, 2, 3, 4, 5].map(star => <Pressable key={star} onPress={() => setRating(star)} accessibilityRole="button" accessibilityLabel={`${star} star${star === 1 ? "" : "s"}`} style={{ padding: 5 }}>
          <Text style={{ color: colors.accent, fontSize: 28 }}>{star <= rating ? "★" : "☆"}</Text>
        </Pressable>)}
      </View>
      <Field placeholder="Share your experience" value={reviewComment} onChangeText={setReviewComment} multiline />
      <Button title="Submit review" onPress={submitReview} loading={reviewing} />
    </View>}
  </ScrollView>;
}
