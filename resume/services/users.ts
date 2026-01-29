import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/constants/firebase";
import type { User } from "firebase/auth";

function providerFromUser(user: User): "password" | "google" {
  const id = user.providerData?.[0]?.providerId;
  if (id === "google.com") return "google";
  return "password";
}

function usernameFromEmail(email: string | null) {
  if (!email) return null;
  return email.split("@")[0];
}

export async function ensureUserDoc(user: User) {
  const ref = doc(db, "users", user.uid);

  const username = usernameFromEmail(user.email);

  await setDoc(
    ref,
    {
      schemaVersion: 1,
      uid: user.uid,
      email: user.email ?? null,

      // NEW (canonical username)
      username,

      // keep displayName aligned for convenience
      displayName: username,

      provider: providerFromUser(user),

      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    },
    { merge: true }
  );
}