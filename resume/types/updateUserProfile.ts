import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/constants/firebase";

export async function updateUserProfile(uid: string, username: string, email: string) {
  await updateDoc(doc(db, "users", uid), {
    username: username.trim(),
    displayName: username.trim(),
    email: email.trim(),
    updatedAt: serverTimestamp(),
  });
}