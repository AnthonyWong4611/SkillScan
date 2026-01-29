import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/constants/firebase"; // this one is fine if it already works
import type { User } from "firebase/auth";

export async function ensureUserDoc(user: User) {
  const username = user.email?.split("@")[0] ?? "user";

  await setDoc(
    doc(db, "users", user.uid),
    {
      schemaVersion: 1,
      uid: user.uid,
      email: user.email,
      username,
      displayName: username,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    },
    { merge: true }
  );
}