import React, { createContext, useContext, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { router } from "expo-router";
import type { User } from "firebase/auth";
import { onIdTokenChanged, signOut as firebaseSignOut } from "firebase/auth";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import * as Notifications from "expo-notifications";
import { auth, db } from "@/lib/firebase";
import { enableMessageNotifications, showMessageNotification } from "@/lib/notifications";

type AuthValue = {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue>({
  user: null, loading: true, signOut: async () => {}
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, nextUser => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const senderId = response.notification.request.content.data?.senderId;
      if (typeof senderId === "string") {
        router.push({ pathname: "/chat/[id]", params: { id: senderId } });
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified || Platform.OS === "web") return;
    let active = true;
    let firstSnapshot = true;
    let unsubscribe: (() => void) | undefined;

    void enableMessageNotifications().then(enabled => {
      if (!active || !enabled) return;
      unsubscribe = onSnapshot(
        query(collection(db, "messages"), where("receiver_id", "==", user.uid)),
        snapshot => {
          if (firstSnapshot) {
            firstSnapshot = false;
            return;
          }
          for (const change of snapshot.docChanges()) {
            if (change.type !== "added") continue;
            const message = change.doc.data();
            if (message.sender_id === user.uid || AppState.currentState !== "active") continue;
            void showMessageNotification(
              message.sender_id,
              message.sender_name || "New message",
              message.content || (message.attachment_name ? `Sent ${message.attachment_name}` : "Sent an attachment")
            ).catch(error => console.warn("Could not show message notification", error));
          }
        },
        error => console.warn("Could not listen for message notifications", error)
      );
    }).catch(error => console.warn("Could not enable message notifications", error));

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [user?.uid, user?.emailVerified]);

  const signOut = async () => { await firebaseSignOut(auth); };
  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
