import React, { useEffect, useRef, useState } from "react";
import {
  Alert, FlatList, Image, KeyboardAvoidingView, Linking, Platform,
  Pressable, Text, View
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import {
  collection, doc, onSnapshot, query, serverTimestamp,
  setDoc, Timestamp, where
} from "firebase/firestore";
import { deleteObject, ref as storageRef, type StorageReference } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { uploadLocalFile } from "@/lib/uploads";
import { useAuth } from "@/context/AuthContext";
import { Avatar, Field, styles } from "@/components/UI";
import { useTheme } from "@/context/ThemeContext";

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
type AttachmentDraft = {
  uri: string;
  name: string;
  type: string;
  size?: number;
  kind: "image" | "file";
};
type ChatMessage = {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_name?: string;
  content: string;
  created_at?: Timestamp;
  attachment_url?: string;
  attachment_name?: string;
  attachment_type?: string;
  attachment_kind?: "image" | "file";
  attachment_size?: number;
};

const formatMessageTime = (createdAt?: Timestamp) => {
  if (!createdAt) return "";
  const date = createdAt.toDate();
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  if (sameDay) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return date.toLocaleDateString([], { month: "short", day: "numeric" }) + " " +
    date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export default function Chat() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<AttachmentDraft | null>(null);
  const [sending, setSending] = useState(false);
  const [recipient, setRecipient] = useState({ name: name || "Student", avatarUrl: "", accountType: "job_seeker" as "job_seeker" | "recruiter" });
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (!user || !id) return;
    const ownMessages = onSnapshot(query(collection(db, "messages"),
      where("sender_id", "==", user.uid), where("receiver_id", "==", id)), snapshot => {
      const currentMessages = snapshot.docs.map(message => ({ id: message.id, ...message.data() } as ChatMessage));
      setMessages(old => [...old.filter(message => message.sender_id !== user.uid), ...currentMessages]
        .sort((a, b) => (a.created_at?.toMillis() || 0) - (b.created_at?.toMillis() || 0)));
    }, error => Alert.alert("Could not load chat", error.message));
    const receivedMessages = onSnapshot(query(collection(db, "messages"),
      where("receiver_id", "==", user.uid), where("sender_id", "==", id)), snapshot => {
      const currentMessages = snapshot.docs.map(message => ({ id: message.id, ...message.data() } as ChatMessage));
      setMessages(old => [...old.filter(message => message.receiver_id !== user.uid), ...currentMessages]
        .sort((a, b) => (a.created_at?.toMillis() || 0) - (b.created_at?.toMillis() || 0)));
    }, error => Alert.alert("Could not load chat", error.message));
    const unsubscribeProfile = onSnapshot(doc(db, "profiles", id), profile => {
      const data = profile.data();
      if (data) setRecipient({
        name: data.full_name || name || "Student",
        avatarUrl: data.avatar_url || "",
        accountType: data.account_type === "recruiter" ? "recruiter" : "job_seeker"
      });
    });
    return () => {
      ownMessages();
      receivedMessages();
      unsubscribeProfile();
    };
  }, [id, user?.uid]);

  const chooseImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.85
      });
      if (result.canceled) return;
      const image = result.assets[0];
      if (!image) return;
      if (image.fileSize && image.fileSize >= MAX_ATTACHMENT_SIZE) {
        return Alert.alert("File is too large", "Choose an image smaller than 10 MB.");
      }
      setAttachment({
        uri: image.uri,
        name: image.fileName || `image-${Date.now()}.jpg`,
        type: image.mimeType || "image/jpeg",
        size: image.fileSize,
        kind: "image"
      });
    } catch (error) {
      Alert.alert("Could not open photos", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if (file.size && file.size >= MAX_ATTACHMENT_SIZE) {
        return Alert.alert("File is too large", "Choose a file smaller than 10 MB.");
      }
      setAttachment({
        uri: file.uri,
        name: file.name,
        type: file.mimeType || "application/octet-stream",
        size: file.size,
        kind: file.mimeType?.startsWith("image/") ? "image" : "file"
      });
    } catch (error) {
      Alert.alert("Could not open files", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const send = async () => {
    if (!user || !id) return Alert.alert("Sign in required", "Log in before sending messages.");
    const content = draft.trim();
    if (!content && !attachment) return;
    setSending(true);
    let uploadedFile: StorageReference | null = null;
    try {
      const messageRef = doc(collection(db, "messages"));
      let attachmentData = {};
      if (attachment) {
        const path = `message-attachments/${user.uid}/${id}/${messageRef.id}`;
        const url = await uploadLocalFile(attachment.uri, path, attachment.type);
        uploadedFile = storageRef(storage, path);
        attachmentData = {
          attachment_url: url,
          attachment_name: attachment.name,
          attachment_type: attachment.type,
          attachment_kind: attachment.kind,
          attachment_size: attachment.size || 0
        };
      }
      await setDoc(messageRef, {
        sender_id: user.uid,
        receiver_id: id,
        sender_name: user.displayName || "Student",
        content,
        created_at: serverTimestamp(),
        ...attachmentData
      });
      setDraft("");
      setAttachment(null);
    } catch (error) {
      if (uploadedFile) {
        await deleteObject(uploadedFile).catch(cleanupError => {
          console.warn("Could not remove an unsent attachment", cleanupError);
        });
      }
      Alert.alert("Message not sent", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setSending(false);
    }
  };

  const openFile = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert("Could not open attachment", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const mine = item.sender_id === user?.uid;
    return <View style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "86%", marginBottom: 10 }}>
      <View style={{
        backgroundColor: mine ? colors.accent : colors.card,
        borderRadius: 18,
        borderBottomRightRadius: mine ? 5 : 18,
        borderBottomLeftRadius: mine ? 18 : 5,
        borderWidth: mine ? 0 : 1,
        borderColor: colors.line,
        padding: 12
      }}>
        {!!item.content && <Text style={{ color: mine ? colors.accentContrast : colors.ink, fontSize: 15, lineHeight: 21 }}>{item.content}</Text>}
        {!!item.attachment_url && item.attachment_kind === "image" &&
          <Pressable onPress={() => openFile(item.attachment_url!)}>
            <Image source={{ uri: item.attachment_url }} style={{ width: 220, height: 190, borderRadius: 12, marginTop: item.content ? 8 : 0 }} resizeMode="cover" />
          </Pressable>}
        {!!item.attachment_url && item.attachment_kind !== "image" &&
          <Pressable onPress={() => openFile(item.attachment_url!)} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 }}>
            <Ionicons name="document-text-outline" size={24} color={mine ? colors.accentContrast : colors.accent} />
            <View style={{ maxWidth: 180 }}>
              <Text numberOfLines={1} style={{ color: mine ? colors.accentContrast : colors.ink, fontWeight: "700" }}>{item.attachment_name}</Text>
              <Text style={{ color: mine ? colors.accentContrast : colors.muted, fontSize: 11, opacity: mine ? 0.8 : 1 }}>Tap to open</Text>
            </View>
          </Pressable>}
        <Text style={{ color: mine ? colors.accentContrast : colors.muted, fontSize: 10, marginTop: 6, alignSelf: "flex-end", opacity: mine ? 0.8 : 1 }}>
          {formatMessageTime(item.created_at)}
        </Text>
      </View>
    </View>;
  };

  return <KeyboardAvoidingView style={[styles.screen, { backgroundColor: colors.bg }]} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
    <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.card, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
      <Pressable onPress={() => router.back()} accessibilityLabel="Go back" style={{ padding: 4 }}>
        <Ionicons name="arrow-back" size={23} color={colors.ink} />
      </Pressable>
      <Avatar uri={recipient.avatarUrl} name={recipient.name} size={42} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>{recipient.name}</Text>
        <Text style={{ fontSize: 12, color: colors.accent, marginTop: 2, fontWeight: "700" }}>
          {recipient.accountType === "recruiter" ? "Recruiter" : "Looking for opportunities"}
        </Text>
      </View>
    </View>
    <FlatList
      ref={listRef}
      style={{ flex: 1 }}
      data={messages}
      keyExtractor={message => message.id}
      renderItem={renderMessage}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 12, flexGrow: 1, justifyContent: "flex-end" }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
      ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: "center", marginVertical: 20 }}>Say hello to start the conversation.</Text>}
    />
    {attachment && <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingTop: 10, backgroundColor: colors.card }}>
      {attachment.kind === "image"
        ? <Image source={{ uri: attachment.uri }} style={{ width: 42, height: 42, borderRadius: 8 }} />
        : <Ionicons name="document-text-outline" size={30} color={colors.accent} />}
      <Text numberOfLines={1} style={{ flex: 1, color: colors.ink, fontSize: 13 }}>{attachment.name}</Text>
      <Pressable onPress={() => setAttachment(null)} accessibilityLabel="Remove attachment" style={{ padding: 6 }}>
        <Ionicons name="close-circle" size={22} color={colors.muted} />
      </Pressable>
    </View>}
    <View style={{ flexDirection: "row", paddingHorizontal: 10, paddingTop: 10, paddingBottom: 8, backgroundColor: colors.card, alignItems: "flex-end", gap: 5, borderTopWidth: 1, borderTopColor: colors.line }}>
      <Pressable onPress={chooseImage} disabled={sending} accessibilityLabel="Attach photo" style={{ padding: 10 }}>
        <Ionicons name="image-outline" size={22} color={colors.accent} />
      </Pressable>
      <Pressable onPress={chooseFile} disabled={sending} accessibilityLabel="Attach file" style={{ padding: 10 }}>
        <Ionicons name="attach-outline" size={22} color={colors.accent} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Field
          placeholder="Write a message"
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={send}
          returnKeyType="send"
          style={{ marginBottom: 0, paddingVertical: 12, paddingHorizontal: 14, maxHeight: 100, borderRadius: 22 }}
        />
      </View>
      <Pressable
        onPress={send}
        disabled={sending || (!draft.trim() && !attachment)}
        accessibilityLabel={sending ? "Sending message" : "Send message"}
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", opacity: sending || (!draft.trim() && !attachment) ? 0.5 : 1, marginBottom: 2 }}
      >
        <Ionicons name={sending ? "hourglass-outline" : "send"} size={18} color={colors.accentContrast} />
      </Pressable>
    </View>
  </KeyboardAvoidingView>;
}
