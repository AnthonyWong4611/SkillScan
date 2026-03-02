import {
    collection,
    addDoc,
    serverTimestamp,
    getDocs,
    query,
    orderBy
} from "firebase/firestore";
import { db } from "@/constants/firebase";
import type { Resume } from "@/types/resume";
  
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
