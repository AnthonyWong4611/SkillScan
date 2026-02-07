import { useState } from 'react';
import { View, TextInput, Button, Alert, Text, Pressable } from 'react-native';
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
    <View className="flex-1 bg-white justify-center px-6">
  
      {/* Header */}
      <View className="mb-10">
        <Text className="text-3xl font-bold">Create account</Text>
        <Text className="text-gray-500 mt-2">
          Start getting Resume Feedback Now
        </Text>
      </View>
  
      {/* Card */}
      <View className="bg-white rounded-2xl p-5 shadow-md gap-4">
  
        <TextInput
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          className="border border-gray-200 rounded-xl p-4 bg-gray-50"
          value={email}
          onChangeText={setEmail}
        />
  
        <TextInput
          placeholder="Password"
          secureTextEntry
          className="border border-gray-200 rounded-xl p-4 bg-gray-50"
          value={password}
          onChangeText={setPassword}
        />
  
        <TextInput
          placeholder="Confirm password"
          secureTextEntry
          className="border border-gray-200 rounded-xl p-4 bg-gray-50"
          value={confirm}
          onChangeText={setConfirm}
        />
  
        {/* Primary CTA */}
        <Pressable
          onPress={handleRegister}
          disabled={loading}
          className="bg-black rounded-xl py-4 items-center mt-2 active:opacity-80"
        >
          <Text className="text-white font-semibold text-base">
            {loading ? "Creating account..." : "Create Account"}
          </Text>
        </Pressable>
      </View>
  
      {/* Secondary action */}
      <Pressable
        onPress={() => router.back()}
        className="items-center mt-6"
      >
        <Text className="text-gray-600">
          Already have an account?{" "}
          <Text className="font-semibold text-black">Sign in</Text>
        </Text>
      </Pressable>
  
    </View>
  );  
}