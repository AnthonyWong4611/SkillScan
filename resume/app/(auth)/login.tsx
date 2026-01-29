import { useState, useEffect } from "react";
import {
  View,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  Text,
} from "react-native";
import { useRouter } from "expo-router";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";

import { auth } from "@/constants/firebase";
import { ensureUserDoc } from "../../types/ensureUserDoc";

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  /* ---------------------------
     Email/password login
  --------------------------- */

  const handleLogin = async () => {
    try {
      if (!email || !password) {
        return Alert.alert("Enter email and password");
      }

      setLoading(true);

      const cred = await signInWithEmailAndPassword(auth, email, password);

      // ✅ single source of truth
      await ensureUserDoc(cred.user);

    } catch (e: any) {
      Alert.alert("Login failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------
     Redirect if logged in
  --------------------------- */

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) router.replace("/(tabs)/upload"); // cleaner absolute route
    });

    return unsub;
  }, []);

  /* ---------------------------
     UI
  --------------------------- */

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Log In</Text>

      <TextInput
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        placeholder="Password"
        secureTextEntry
        style={styles.input}
        value={password}
        onChangeText={setPassword}
      />

      <Button
        title={loading ? "Loading..." : "Log In"}
        onPress={handleLogin}
      />

      <View style={styles.divider} />

      <Button
        title="Create Account"
        onPress={() => router.push("/register")} // 👈 go to register screen
      />
    </View>
  );
}

/* ---------------------------
   Styles
--------------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
  },
  divider: {
    height: 20,
  },
});