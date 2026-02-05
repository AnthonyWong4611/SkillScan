import { useState } from 'react';
import { View, TextInput, Button, Alert, Text } from 'react-native';
import { useRouter } from "expo-router";

import {
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";

import { auth } from "@/constants/firebase";
import { ensureUserDoc } from "../../types/ensureUserDoc";

export default function RegisterScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    try {
      if (!email || !password || !confirm) {
        return Alert.alert("Please fill all fields");
      }

      if (password !== confirm) {
        return Alert.alert("Passwords do not match");
      }

      setLoading(true);

      // create auth user
      const cred = await createUserWithEmailAndPassword(auth, email, password);

      // derive username automatically
      const username = email.split("@")[0];

      // set firebase auth displayName
      await updateProfile(cred.user, {
        displayName: username,
      });

      // SINGLE source of truth
      await ensureUserDoc(cred.user);

      router.replace("/(tabs)/upload"); // or "/"
    } catch (e: any) {
      Alert.alert("Registration failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 p-6 justify-center gap-3">
      <Text className="text-[22px] font-semibold mb-2">Create Account</Text>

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

      <TextInput
        placeholder="Confirm password"
        secureTextEntry
        className="border border-gray-300 rounded-lg p-3"
        value={confirm}
        onChangeText={setConfirm}
      />

      <Button
        title={loading ? 'Creating...' : 'Register'}
        onPress={handleRegister}
      />

      <View className="h-4" />

      <Button title="Back to Login" onPress={() => router.back()} />
    </View>
  );
}