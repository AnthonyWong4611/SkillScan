import { useState, useEffect } from 'react';
import { View, TextInput, Button, Alert, Text } from 'react-native';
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

  // Regular Email/password login
  const handleLogin = async () => {
    try {
      if (!email || !password) {
        return Alert.alert("Enter email and password");
      }

      setLoading(true);

      const cred = await signInWithEmailAndPassword(auth, email, password);

      // single source of truth
      await ensureUserDoc(cred.user);

    } catch (e: any) {
      Alert.alert("Login failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  // Redirect when logged in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) router.replace("/(tabs)/upload"); // cleaner absolute route
    });

    return unsub;
  }, []);

  return (
    <View className="flex-1 p-6 justify-center gap-3">
      <Text className="text-[22px] font-semibold mb-2">Log In</Text>

      <TextInput
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        className="border border-gray-300 rounded-lg p-3"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        placeholder="Password"
        secureTextEntry
        className="border border-gray-300 rounded-lg p-3"
        value={password}
        onChangeText={setPassword}
      />

      <Button
        title={loading ? 'Loading...' : 'Log In'}
        onPress={handleLogin}
      />

      <View className="h-5" />

      <Button
        title="Create Account"
        onPress={() => router.push('/register')}
      />
    </View>
  );
}