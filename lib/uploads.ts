import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "@/lib/firebase";

export async function uploadLocalFile(uri: string, path: string, contentType: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error("Could not read the selected file.");
  const blob = await response.blob();
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, blob, { contentType });
  return getDownloadURL(storageRef);
}
