import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, ScrollView, Modal } from 'react-native';
import { auth } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { useTheme } from '@/contexts/ThemeProvider';
import { updateUserProfile } from '@/types/updateUserProfile';
import {
  updateProfile,
  updateEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  onAuthStateChanged,
  reload,
} from 'firebase/auth';

export default function Profile() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const { colors } = useTheme();
  const slate = colors.slate ?? {};

  useEffect(() => {
    const u = auth.currentUser;
    if (u) {
      setUsername(u.displayName ?? '');
      setEmail(u.email ?? '');
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUsername(user.displayName ?? '');
        setEmail(user.email ?? '');
      } else {
        setUsername('');
        setEmail('');
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSaveProfile = async () => {
    if (!username.trim()) {
      return Alert.alert('Username required', 'Please enter a username.');
    }

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValid) {
      return Alert.alert('Invalid email', 'Enter a valid email.');
    }

    const user = auth.currentUser;
    if (!user) return Alert.alert('Not signed in', 'No authenticated user.');

    try {
      setLoading(true);

      if (user.displayName !== username) {
        await updateProfile(user, { displayName: username });
      }

      if (user.email !== email) {
        try {
          await updateEmail(user, email);
        } catch (err: any) {
          if (err?.code === 'auth/requires-recent-login') {
            Alert.alert(
              'Re-authentication required',
              'To change your email, please re-login and try again.',
            );
            return;
          }
          throw err;
        }
      }

      await updateUserProfile(user.uid, username, email);
      await reload(user);
      Alert.alert('Profile updated');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async () => {
    if (!currentPassword) return Alert.alert('Missing current password');
    if (newPassword.length < 8) return Alert.alert('Password must be 8+ characters');
    if (newPassword !== confirmNewPassword) return Alert.alert('Passwords do not match');

    const user = auth.currentUser;
    if (!user) return Alert.alert('Not signed in', 'No authenticated user.');

    try {
      setPwLoading(true);

      const cred = EmailAuthProvider.credential(user.email || '', currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);

      Alert.alert('Saved', 'Password updated.');

      setPwModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  const closePwModal = () => {
    setPwModalOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  return (
    <>
      <ScrollView
        className="flex-1"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: 24 }}
      >
        <Text className="text-2xl font-bold mb-6" style={{ color: colors.text }}>
          Profile
        </Text>

        <View
          className="rounded-2xl p-5 gap-4 border"
          style={[
            {
              backgroundColor: colors.card,
              borderColor: slate[100] ?? '#E2E8F0',
            },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text className="text-sm font-medium" style={{ color: slate[700] ?? colors.text }}>
            Username
          </Text>
          <TextInput
            placeholder="Username"
            placeholderTextColor={slate[400] ?? '#94A3B8'}
            autoCapitalize="none"
            style={{
              borderWidth: 1,
              borderColor: slate[100] ?? '#E2E8F0',
              borderRadius: 12,
              padding: 14,
              backgroundColor: colors.surface,
              color: colors.text,
            }}
            value={username}
            onChangeText={setUsername}
          />

          <Text className="text-sm font-medium" style={{ color: slate[700] ?? colors.text }}>
            Email
          </Text>
          <TextInput
            placeholder="Email"
            placeholderTextColor={slate[400] ?? '#94A3B8'}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{
              borderWidth: 1,
              borderColor: slate[100] ?? '#E2E8F0',
              borderRadius: 12,
              padding: 14,
              backgroundColor: colors.surface,
              color: colors.text,
            }}
            value={email}
            onChangeText={setEmail}
          />

          <View className="h-px my-2" style={{ backgroundColor: slate[100] ?? '#E2E8F0' }} />

          <Pressable
            onPress={() => setPwModalOpen(true)}
            className="rounded-xl py-4 items-center mt-2 active:opacity-80"
            style={{ backgroundColor: colors.tint }}
          >
            <Text className="text-white font-semibold text-base">Change Password</Text>
          </Pressable>

          <Pressable
            onPress={handleSaveProfile}
            disabled={loading}
            className={`rounded-xl py-4 items-center mt-2 active:opacity-80 ${loading ? 'opacity-60' : ''}`}
            style={{ backgroundColor: colors.tint }}
          >
            <Text className="text-white font-semibold text-base">
              {loading ? 'Saving...' : 'Save Changes'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={pwModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closePwModal}
      >
        <View className="flex-1 justify-center px-6" style={{ backgroundColor: '#00000066' }}>
          <View
            className="rounded-2xl p-5 gap-4 border"
            style={{
              backgroundColor: colors.card,
              borderColor: slate[100] ?? '#E2E8F0',
            }}
          >
            <Text className="text-lg font-semibold" style={{ color: colors.text }}>
              Change Password
            </Text>

            <Text className="text-sm font-medium" style={{ color: slate[700] ?? colors.text }}>
              Current Password
            </Text>
            <TextInput
              placeholder="Current password"
              placeholderTextColor={slate[400] ?? '#94A3B8'}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: slate[100] ?? '#E2E8F0',
                borderRadius: 12,
                padding: 14,
                backgroundColor: colors.surface,
                color: colors.text,
              }}
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />

            <Text className="text-sm font-medium" style={{ color: slate[700] ?? colors.text }}>
              New Password
            </Text>
            <TextInput
              placeholder="New password"
              placeholderTextColor={slate[400] ?? '#94A3B8'}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: slate[100] ?? '#E2E8F0',
                borderRadius: 12,
                padding: 14,
                backgroundColor: colors.surface,
                color: colors.text,
              }}
              value={newPassword}
              onChangeText={setNewPassword}
            />

            <Text className="text-sm font-medium" style={{ color: slate[700] ?? colors.text }}>
              Confirm New Password
            </Text>
            <TextInput
              placeholder="Confirm new password"
              placeholderTextColor={slate[400] ?? '#94A3B8'}
              secureTextEntry
              style={{
                borderWidth: 1,
                borderColor: slate[100] ?? '#E2E8F0',
                borderRadius: 12,
                padding: 14,
                backgroundColor: colors.surface,
                color: colors.text,
              }}
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={closePwModal}
                disabled={pwLoading}
                className={`flex-1 rounded-xl py-4 items-center active:opacity-80 ${pwLoading ? 'opacity-60' : ''}`}
                style={{
                  borderWidth: 1,
                  borderColor: slate[100] ?? '#E2E8F0',
                  backgroundColor: colors.surface,
                }}
              >
                <Text className="font-semibold text-base" style={{ color: colors.text }}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSavePassword}
                disabled={pwLoading}
                className={`flex-1 rounded-xl py-4 items-center active:opacity-80 ${pwLoading ? 'opacity-60' : ''}`}
                style={{ backgroundColor: colors.tint }}
              >
                <Text className="text-white font-semibold text-base">
                  {pwLoading ? 'Saving...' : 'Save'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
