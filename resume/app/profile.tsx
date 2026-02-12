import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Alert, ScrollView, Modal } from "react-native";

export default function Profile() {
  const [username, setUsername] = useState("tester");
  const [email, setEmail] = useState("tester@example.com");

  const [loading, setLoading] = useState(false);

  // Password modal state
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Save profile info ONLY (username/email)
  const handleSaveProfile = async () => {
    if (!username.trim()) {
      return Alert.alert("Username required", "Please enter a username.");
    }

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValid) {
      return Alert.alert("Invalid email", "Enter a valid email.");
    }

    try {
      setLoading(true);
      // TODO: Replace with API call
      await new Promise((r) => setTimeout(r, 800));
      Alert.alert("Saved", "Profile updated.");
    } finally {
      setLoading(false);
    }
  };

  // Save password ONLY (modal)
  const handleSavePassword = async () => {
    if (!currentPassword) return Alert.alert("Missing current password");
    if (newPassword.length < 8) return Alert.alert("Password must be 8+ characters");
    if (newPassword !== confirmNewPassword) return Alert.alert("Passwords don’t match");

    try {
      setPwLoading(true);
      // TODO: Replace with API call
      await new Promise((r) => setTimeout(r, 800));

      Alert.alert("Saved", "Password updated.");

      setPwModalOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } finally {
      setPwLoading(false);
    }
  };

  const closePwModal = () => {
    setPwModalOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
  };

  return (
    <>
      <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="p-6">
        <Text className="text-2xl font-bold mb-6">Profile</Text>

        {/* Single Card */}
        <View className="bg-white rounded-2xl p-5 shadow-md gap-4">
          {/* Username */}
          <Text className="text-sm font-medium text-gray-700">Username</Text>
          <TextInput
            placeholder="Username"
            autoCapitalize="none"
            className="border border-gray-200 rounded-xl p-4 bg-gray-50"
            value={username}
            onChangeText={setUsername}
          />

          {/* Email */}
          <Text className="text-sm font-medium text-gray-700">Email</Text>
          <TextInput
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            className="border border-gray-200 rounded-xl p-4 bg-gray-50"
            value={email}
            onChangeText={setEmail}
          />

          {/* Divider */}
          <View className="h-px bg-gray-100 my-2" />

          {/* Change Password button (opens modal) */}
          <Pressable
            onPress={() => setPwModalOpen(true)}
            className="bg-black rounded-xl py-4 items-center mt-2 active:opacity-80"
          >
            <Text className="text-white font-semibold text-base">Change Password</Text>
          </Pressable>

          {/* Save profile */}
          <Pressable
            onPress={handleSaveProfile}
            disabled={loading}
            className={`bg-black rounded-xl py-4 items-center mt-2 active:opacity-80 ${
              loading ? "opacity-60" : ""
            }`}
          >
            <Text className="text-white font-semibold text-base">
              {loading ? "Saving..." : "Save Changes"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* ✅ Modal must be rendered here */}
      <Modal
        visible={pwModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closePwModal}
      >
        <View className="flex-1 bg-black/40 justify-center px-6">
          <View className="bg-white rounded-2xl p-5 shadow-md gap-4">
            <Text className="text-lg font-semibold">Change Password</Text>
            
            {/* Current password */}
            <Text className="text-sm font-medium text-gray-700">Current Password</Text>
            <TextInput
              placeholder="Current password"
              secureTextEntry
              className="border border-gray-200 rounded-xl p-4 bg-gray-50"
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />

            {/* New password */}
            <Text className="text-sm font-medium text-gray-700">New Password</Text>
            <TextInput
              placeholder="New password"
              secureTextEntry
              className="border border-gray-200 rounded-xl p-4 bg-gray-50"
              value={newPassword}
              onChangeText={setNewPassword}
            />

            {/* Confirm new password */}
            <Text className="text-sm font-medium text-gray-700">Confirm New Password</Text>
            <TextInput
              placeholder="Confirm new password"
              secureTextEntry
              className="border border-gray-200 rounded-xl p-4 bg-gray-50"
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={closePwModal}
                disabled={pwLoading}
                className={`flex-1 border border-gray-200 rounded-xl py-4 items-center active:opacity-80 ${
                  pwLoading ? "opacity-60" : ""
                }`}
              >
                <Text className="font-semibold text-base">Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleSavePassword}
                disabled={pwLoading}
                className={`flex-1 bg-black rounded-xl py-4 items-center active:opacity-80 ${
                  pwLoading ? "opacity-60" : ""
                }`}
              >
                <Text className="text-white font-semibold text-base">
                  {pwLoading ? "Saving..." : "Save"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}