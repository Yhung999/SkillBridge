import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { addDoc, collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

type ServiceDetail = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  price: number;
  user_id: string;
  full_name?: string;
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
    try {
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
  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content}>
    <Heading title={item.title} subtitle={`${item.category || "General"} · Posted by ${item.full_name || "Student"}`} />
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}><Text style={{ fontSize: 15, lineHeight: 23, color: colors.ink }}>{item.description}</Text><Text style={{ fontWeight: "900", fontSize: 20, marginTop: 16, color: colors.accent }}>{Number(item.price) ? `₦${Number(item.price).toLocaleString()}` : "Price negotiable"}</Text></View>
    {item.user_id !== user?.uid && <><Button title="Request this service" onPress={request} /><View style={{ height: 10 }} /><Button title="Message student" onPress={message} secondary /></>}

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
