import type { Timestamp } from "firebase/firestore";

export type UserProvider = "password" | "google";

export interface UserDocV1 {
  schemaVersion: 1;
  uid: string;
  email: string | null;
  username: string;
  displayName: string | null;
  provider: UserProvider;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}