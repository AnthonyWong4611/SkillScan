import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "@/constants/firebase";
import type { Resume } from "@/types/resume";

function getUploadedAtMillis(uploadedAt: Resume["uploadedAt"]) {
  if (uploadedAt && typeof uploadedAt === "object") {
    if (typeof (uploadedAt as any).toMillis === "function") {
      return (uploadedAt as any).toMillis();
    }
    if (typeof (uploadedAt as any).seconds === "number") {
      return (uploadedAt as any).seconds * 1000;
    }
  }
  return 0;
}
  
export async function saveResume(
  userId: string,
  resume: Omit<Resume, "uploadedAt">
) {
  const resumesRef = collection(db, "users", userId, "resumes");

  const created = await addDoc(resumesRef, {
    ...resume,
    uploadedAt: serverTimestamp(),
  });
  return created.id;
}
  
export async function fetchResumes(userId: string): Promise<Resume[]> {
  const resumesRef = collection(db, "users", userId, "resumes");
  const q = query(resumesRef, orderBy("uploadedAt", "desc"));
  const snapshot = await getDocs(q);
  const resumes: Resume[] = snapshot.docs.map(doc => ({
    id: doc.id,
    ...(doc.data() as Omit<Resume, "id">),
  }));
  return resumes;
}

export async function fetchLatestResume(userId: string): Promise<Resume | null> {
  const resumesRef = collection(db, "users", userId, "resumes");
  const q = query(resumesRef, orderBy("uploadedAt", "desc"), limit(1));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;

  const docSnap = snapshot.docs[0];
  return {
    id: docSnap.id,
    ...(docSnap.data() as Omit<Resume, "id">),
  };
}

export async function fetchResumeByFileHash(
  userId: string,
  fileHash: string,
): Promise<Resume | null> {
  const resumesRef = collection(db, "users", userId, "resumes");
  const q = query(resumesRef, where("fileHash", "==", fileHash));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;

  const matches: Resume[] = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as Omit<Resume, "id">),
  }));

  matches.sort(
    (left, right) => getUploadedAtMillis(right.uploadedAt) - getUploadedAtMillis(left.uploadedAt),
  );

  return matches[0] ?? null;
}
