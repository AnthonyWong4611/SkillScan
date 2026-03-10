import { useState, useEffect, useRef } from 'react';
import { View, TextInput, Alert, Text, Pressable , Image } from 'react-native';
import { useRouter } from "expo-router";



import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";
import type { FirebaseError } from "firebase/app";

import { auth } from "@/constants/firebase";
import { platformStyles } from "@/constants/platform-styles";
import { useTheme } from "@/contexts/ThemeProvider";
import { ensureUserDoc } from "../../types/ensureUserDoc";

export default function LoginScreen() {
  const router = useRouter();
  const passwordInputRef = useRef<TextInput>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { colors } = useTheme();
  const slate = colors.slate ?? {};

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
      const code = (e as FirebaseError)?.code;
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        Alert.alert("Login failed", "Email or password is incorrect.");
      } else {
        Alert.alert("Login failed", "Unable to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Redirect when logged in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace('/(tabs)');
      }
    });

    return unsub;
  }, [router]);

  return (
    <View className="flex-1 justify-center px-6" style={{ backgroundColor: colors.background }}>
  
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
        <Text style={{ textAlign: "center", color: slate[500] ?? '#64748B' }} className="mt-2">
          AI resume feedback on demand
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
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => passwordInputRef.current?.focus()}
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
          ref={passwordInputRef}
          returnKeyType="go"
          onSubmitEditing={() => {
            void handleLogin();
          }}
        />
  
        {/* Primary button */}
        <Pressable
          onPress={handleLogin}
          disabled={loading}
          className="rounded-xl py-4 items-center mt-2 active:opacity-80"
          style={{ backgroundColor: colors.tint }}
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
        <Text style={{ color: slate[500] ?? '#64748B' }}>
          New here? <Text className="font-semibold" style={{ color: colors.text }}>Create account</Text>
        </Text>
      </Pressable>
  
    </View>
  );  
}
