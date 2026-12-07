import React, { useEffect, useState } from "react";
import { Alert, ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { collection, doc, getDoc, getDocs, addDoc, updateDoc, serverTimestamp, query as firestoreQuery, Timestamp, where } from "firebase/firestore";
import { getIdToken, reload } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Avatar, Field, Heading, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

type Message = {
  sender_id: string;
  receiver_id: string;
  content: string;
  attachment_name?: string;
  created_at?: Timestamp;
};
type Person = { id: string; full_name: string; avatar_url?: string; account_type?: "job_seeker" | "recruiter"; last?: string; last_at?: Timestamp };
type ConnectionRequest = {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_name?: string;
  status: "pending" | "accepted" | "refused";
};

const formatConversationTime = (timestamp?: Timestamp) => {
  if (!timestamp) return "";
  const date = timestamp.toDate();
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

export default function Messages() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [people, setPeople] = useState<Person[]>([]);
  const [searchId, setSearchId] = useState("");
  const [foundPerson, setFoundPerson] = useState<Person | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [incomingRequests, setIncomingRequests] = useState<ConnectionRequest[]>([]);
  const [connectionActionId, setConnectionActionId] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!user) { setPeople([]); setLoading(false); return; }
      setLoading(true);
      try {
        const [sent, received] = await Promise.all([
          getDocs(firestoreQuery(collection(db, "messages"), where("sender_id", "==", user.uid))),
          getDocs(firestoreQuery(collection(db, "messages"), where("receiver_id", "==", user.uid)))
        ]);
        const messages = [...sent.docs, ...received.docs]
          .map(message => message.data() as Message)
          .sort((a, b) => (b.created_at?.toMillis() || 0) - (a.created_at?.toMillis() || 0));
        const ids = [...new Set(messages.map(message =>
          message.sender_id === user.uid ? message.receiver_id : message.sender_id
        ))];
        const profiles = await Promise.all(ids.map(async id => {
          const profile = await getDoc(doc(db, "profiles", id));
          const data = profile.data();
          return {
            id,
            full_name: data?.full_name || "Student",
            avatar_url: data?.avatar_url,
            account_type: data?.account_type === "recruiter" ? "recruiter" : "job_seeker"
          } satisfies Person;
        }));
        if (active) {
          setPeople(profiles.map(person => {
            const latestMessage = messages.find(message =>
              message.sender_id === person.id || message.receiver_id === person.id
            );
            return {
              ...person,
              last: latestMessage?.content || latestMessage?.attachment_name || "Start a conversation",
              last_at: latestMessage?.created_at
            };
          }));
        }
      } catch (error) {
        if (active) Alert.alert("Could not load messages", error instanceof Error ? error.message : "Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [user?.uid]);

  useEffect(() => {
    if (!user) { setIncomingRequests([]); return; }
    let active = true;
    const loadRequests = async () => {
      try {
        await reload(user).catch(() => undefined);
        await getIdToken(auth.currentUser || user, true).catch(() => undefined);
        const snapshot = await getDocs(firestoreQuery(
          collection(db, "connection_requests"),
          where("receiver_id", "==", user.uid)
        ));
        if (active) {
          setIncomingRequests(snapshot.docs
            .map(request => ({ id: request.id, ...request.data() } as ConnectionRequest))
            .filter(request => request.status === "pending"));
        }
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : "Please try again.";
          console.warn("Could not load connection requests", error);
          if (!message.toLowerCase().includes("permission")) {
            Alert.alert("Could not load connection requests", message);
          }
        }
      }
    };
    void loadRequests();
    return () => { active = false; };
  }, [user?.uid]);

  const findPerson = async () => {
    const id = searchId.trim();
    if (!id) return Alert.alert("Enter an ID", "Paste the SkillBridge ID shared by the student.");
    if (!user) return Alert.alert("Sign in required", "Log in before looking up students.");
    if (id === user.uid) return Alert.alert("That’s your ID", "Share it with someone else so they can find you.");
    setSearching(true);
    setFoundPerson(null);
    try {
      const profile = await getDoc(doc(db, "profiles", id));
      if (!profile.exists()) {
        Alert.alert("No student found", "Check the ID and try again.");
        return;
      }
      const data = profile.data();
      setFoundPerson({
        id: profile.id,
        full_name: data.full_name || "Student",
        avatar_url: data.avatar_url,
        account_type: data.account_type === "recruiter" ? "recruiter" : "job_seeker"
      });
    } catch (error) {
      Alert.alert("Could not search", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSearching(false);
    }
  };

  const sendConnectionRequest = async (person: Person) => {
    if (!user) return;
    setConnectionActionId(person.id);
    try {
      const existing = await getDocs(firestoreQuery(
        collection(db, "connection_requests"),
        where("sender_id", "==", user.uid)
      ));
      const alreadyRequested = existing.docs.some(request => {
        const data = request.data();
        return data.receiver_id === person.id && data.status === "pending";
      });
      if (alreadyRequested) {
        Alert.alert("Request already sent", `You already sent ${person.full_name} a connection request.`);
        return;
      }
      await addDoc(collection(db, "connection_requests"), {
        sender_id: user.uid,
        sender_name: user.displayName || "SkillBridge member",
        receiver_id: person.id,
        status: "pending",
        created_at: serverTimestamp()
      });
      Alert.alert("Request sent", `Your connection request was sent to ${person.full_name}.`);
    } catch (error) {
      Alert.alert("Could not send request", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setConnectionActionId("");
    }
  };

  const respondToConnection = async (request: ConnectionRequest, status: "accepted" | "refused") => {
    setConnectionActionId(request.id);
    try {
      await updateDoc(doc(db, "connection_requests", request.id), { status, responded_at: serverTimestamp() });
      setIncomingRequests(old => old.filter(item => item.id !== request.id));
      Alert.alert(status === "accepted" ? "Connection accepted" : "Connection refused",
        status === "accepted" ? "You can now continue the conversation." : "The connection request was declined.");
    } catch (error) {
      Alert.alert("Could not update request", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setConnectionActionId("");
    }
  };

  const openChat = (person: Person) => router.push({
    pathname: "/chat/[id]",
    params: { id: person.id, name: person.full_name }
  });

  return <ScrollView style={[styles.screen, { backgroundColor: colors.bg }]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Heading title="Messages" subtitle="Keep in touch, or start a conversation with someone new." />
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, padding: 18 }]}>
      <Text style={{ color: colors.ink, fontWeight: "800", fontSize: 16 }}>Find a member</Text>
      <Text style={{ color: colors.muted, marginTop: 4, marginBottom: 13 }}>Search with their SkillBridge ID. The member is marked as a recruiter or as someone looking for opportunities.</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
        <Field
          placeholder="Paste student ID"
          value={searchId}
          onChangeText={value => { setSearchId(value); setFoundPerson(null); }}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={findPerson}
          returnKeyType="search"
          style={{ flex: 1, marginBottom: 0, paddingVertical: 13 }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search student ID"
          onPress={findPerson}
          disabled={searching}
          style={{ height: 50, width: 50, borderRadius: 15, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}
        >
          {searching ? <ActivityIndicator color={colors.accentContrast} /> : <Ionicons name="search" size={20} color={colors.accentContrast} />}
        </Pressable>
      </View>
      {foundPerson && <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line }}>
        <Avatar uri={foundPerson.avatar_url} name={foundPerson.full_name} size={46} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.ink, fontWeight: "800", fontSize: 15 }}>{foundPerson.full_name}</Text>
          <Text style={{ color: colors.accent, fontSize: 12, marginTop: 3, fontWeight: "700" }}>
            {foundPerson.account_type === "recruiter" ? "Recruiter" : "Looking for opportunities"}
          </Text>
        </View>
        <View style={{ gap: 6 }}>
          <Pressable onPress={() => sendConnectionRequest(foundPerson)} disabled={connectionActionId === foundPerson.id} style={{ backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 7, paddingHorizontal: 10 }}>
            <Text style={{ color: colors.accentContrast, fontWeight: "800", fontSize: 12 }}>{connectionActionId === foundPerson.id ? "Sending..." : "Connect"}</Text>
          </Pressable>
          <Pressable onPress={() => openChat(foundPerson)} style={{ alignItems: "center" }}>
            <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 12 }}>Message</Text>
          </Pressable>
        </View>
      </View>}
    </View>

    {incomingRequests.length > 0 && <View style={{ marginTop: 8 }}>
      <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "800", marginBottom: 12 }}>Connection requests</Text>
      {incomingRequests.map(request => <View key={request.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Text style={{ color: colors.ink, fontWeight: "800" }}>{request.sender_name || "SkillBridge member"}</Text>
        <Text style={{ color: colors.muted, marginTop: 4 }}>Wants to connect with you</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          <Pressable onPress={() => respondToConnection(request, "accepted")} disabled={connectionActionId === request.id} style={{ flex: 1, backgroundColor: colors.accent, borderRadius: 12, alignItems: "center", paddingVertical: 10 }}>
            <Text style={{ color: colors.accentContrast, fontWeight: "800" }}>Accept</Text>
          </Pressable>
          <Pressable onPress={() => respondToConnection(request, "refused")} disabled={connectionActionId === request.id} style={{ flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: 12, alignItems: "center", paddingVertical: 10 }}>
            <Text style={{ color: colors.ink, fontWeight: "800" }}>Refuse</Text>
          </Pressable>
        </View>
      </View>)}
    </View>}

    <Text style={{ color: colors.ink, fontSize: 19, fontWeight: "800", marginTop: 8, marginBottom: 12 }}>Your conversations</Text>
    {loading ? <ActivityIndicator style={{ marginTop: 20 }} color={colors.accent} /> :
      people.map(person => <Pressable
        key={person.id}
        onPress={() => openChat(person)}
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, flexDirection: "row", alignItems: "center", gap: 13, padding: 14 }]}
      >
        <Avatar uri={person.avatar_url} name={person.full_name} size={48} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.ink, fontWeight: "800", fontSize: 15 }}>{person.full_name}</Text>
          <Text style={{ color: colors.accent, fontSize: 11, marginTop: 2, fontWeight: "700" }}>
            {person.account_type === "recruiter" ? "Recruiter" : "Looking for opportunities"}
          </Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>{person.last}</Text>
        </View>
        {!!person.last_at && <Text style={{ color: colors.muted, fontSize: 11 }}>{formatConversationTime(person.last_at)}</Text>}
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>)}
    {!loading && people.length === 0 && <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line, alignItems: "center", paddingVertical: 25 }]}>
      <Ionicons name="chatbubbles-outline" size={28} color={colors.muted} />
      <Text style={{ color: colors.muted, textAlign: "center", marginTop: 9 }}>No conversations yet. Search for a student ID to say hello.</Text>
    </View>}
  </ScrollView>;
}
