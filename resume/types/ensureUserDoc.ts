import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/constants/firebase";
import type { User } from "firebase/auth";

export async function ensureUserDoc(user: User) {
  const username = user.email?.split("@")[0] ?? "user";
  const userRef = doc(db, "users", user.uid);

  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    // First time: create document with createdAt
    await setDoc(userRef, {
      schemaVersion: 1,
      uid: user.uid,
      email: user.email,
      username,
      displayName: username,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
  } else {
    // Existing user: only update lastLoginAt
    await setDoc(
      userRef,
      {
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
}