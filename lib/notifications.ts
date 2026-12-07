import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function enableMessageNotifications() {
  if (Platform.OS === "web") return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("messages", {
      name: "Messages",
      importance: Notifications.AndroidImportance.HIGH
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (permission.status !== "granted") {
    permission = await Notifications.requestPermissionsAsync();
  }
  return permission.status === "granted";
}

export async function showMessageNotification(senderId: string, senderName: string, body: string) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: senderName || "New message",
      body: body || "Sent an attachment",
      data: { senderId },
      sound: true,
      ...(Platform.OS === "android" ? { channelId: "messages" } : {})
    },
    trigger: null
  });
}
