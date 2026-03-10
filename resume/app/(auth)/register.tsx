import { useState } from 'react';
import { View, TextInput, Alert, Text, Pressable } from 'react-native';
import { useRouter } from "expo-router";

import {
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";

import { auth } from "@/constants/firebase";
import { platformStyles } from "@/constants/platform-styles";
import { useTheme } from "@/contexts/ThemeProvider";
import { ensureUserDoc } from "../../types/ensureUserDoc";

export default function RegisterScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const { colors } = useTheme();
  const slate = colors.slate ?? {};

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

      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert("Registration failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 justify-center px-6" style={{ backgroundColor: colors.background }}>
  
      {/* Header */}
      <View className="mb-10">
        <Text className="text-3xl font-bold" style={{ color: colors.text }}>Create account</Text>
        <Text className="mt-2" style={{ color: slate[500] ?? '#64748B' }}>
          Start getting Resume Feedback Now
        </Text>
      </View>
  
      {/* Card */}
      <View
        className="rounded-2xl p-5 gap-4"
        style={[
          {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: slate[100] ?? '#E2E8F0',
          },
          platformStyles.shadowCardSubtle,
        ]}
      >
  
        <TextInput
          placeholder="Email"
          placeholderTextColor={slate[400] ?? '#94A3B8'}
          autoCapitalize="none"
          keyboardType="email-address"
          style={{
            borderWidth: 1,
            borderColor: slate[100] ?? '#E2E8F0',
            borderRadius: 12,
            padding: 16,
            backgroundColor: colors.surface,
            color: colors.text,
          }}
          value={email}
          onChangeText={setEmail}
        />
  
        <TextInput
          placeholder="Password"
          placeholderTextColor={slate[400] ?? '#94A3B8'}
          secureTextEntry
          style={{
            borderWidth: 1,
            borderColor: slate[100] ?? '#E2E8F0',
            borderRadius: 12,
            padding: 16,
            backgroundColor: colors.surface,
            color: colors.text,
          }}
          value={password}
          onChangeText={setPassword}
        />
  
        <TextInput
          placeholder="Confirm password"
          placeholderTextColor={slate[400] ?? '#94A3B8'}
          secureTextEntry
          style={{
            borderWidth: 1,
            borderColor: slate[100] ?? '#E2E8F0',
            borderRadius: 12,
            padding: 16,
            backgroundColor: colors.surface,
            color: colors.text,
          }}
          value={confirm}
          onChangeText={setConfirm}
        />
  
        {/* Primary CTA */}
        <Pressable
          onPress={handleRegister}
          disabled={loading}
          className="rounded-xl py-4 items-center mt-2 active:opacity-80"
          style={{ backgroundColor: colors.tint }}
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
        <Text style={{ color: slate[500] ?? '#64748B' }}>
          Already have an account?{" "}
          <Text className="font-semibold" style={{ color: colors.text }}>Sign in</Text>
        </Text>
      </Pressable>
  
    </View>
  );  
}
