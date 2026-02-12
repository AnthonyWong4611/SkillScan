import { useState, useEffect } from 'react';
import { View, TextInput, Button, Alert, Text, Pressable } from 'react-native';
import { useRouter } from "expo-router";
import { Image } from "react-native";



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
    <View className="flex-1 bg-white justify-center px-6">
  
      {/* Header */}
      <View className="mb-10">
        <Image
          source={require("../../assets/skillscan-logo/logo.png")}
          style={{ 
            width: 400, 
            height: 400,
            position: "absolute",
            top: -250,
            left: -10,
          }}
          resizeMode="contain"
        />
        <Text style={{ textAlign: "center" }} className="text-3xl font-bold">SkillScan</Text>
        <Text style={{ textAlign: "center" }} className="text-gray-500 mt-2">
          AI resume feedback on demand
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
  
        {/* Primary button */}
        <Pressable
          onPress={handleLogin}
          disabled={loading}
          className="bg-black rounded-xl py-4 items-center mt-2 active:opacity-80"
        >
          <Text className="text-white font-semibold text-base">
            {loading ? "Signing in..." : "Sign In"}
          </Text>
        </Pressable>
      </View>
  
      {/* Secondary action */}
      <Pressable
        onPress={() => router.push("/register")}
        className="items-center mt-6"
      >
        <Text className="text-gray-600">
          New here? <Text className="font-semibold text-black">Create account</Text>
        </Text>
      </Pressable>
  
    </View>
  );  
}