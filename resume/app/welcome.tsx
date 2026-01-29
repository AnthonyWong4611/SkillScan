import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Button } from "react-native";
import { useRouter } from "expo-router";

import { auth } from "@/constants/firebase";
import { db } from "@/constants/firebase";
import { doc, getDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";

export default function WelcomeScreen() {
  const router = useRouter();
  const [username, setUsername] = useState("");

  useEffect(() => {
    const loadUser = async () => {
      const user = auth.currentUser;
      if (!user) return router.replace("/login");

      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        setUsername(snap.data().username);
      }
    };

    loadUser();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    router.replace("/login");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome {username} 👋</Text>

      <Button title="Logout" onPress={handleLogout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "600",
    marginBottom: 20,
  },
});