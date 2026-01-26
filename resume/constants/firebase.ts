// constants/firebase.ts

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAhcswNSV-KNA4yk3Gxi1kgT8DP-dAaX1s",
    authDomain: "team9-firebase.firebaseapp.com",
    projectId: "team9-firebase",
    storageBucket: "team9-firebase.firebasestorage.app",
    messagingSenderId: "43962328105",
    appId: "1:43962328105:web:fb98ca9b5a8c78ece72838",
    measurementId: "G-RDT5412HV9"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
