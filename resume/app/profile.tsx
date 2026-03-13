import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { auth } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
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
              'To change your email, please re-login and try again.'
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
      closePwModal();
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
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 18, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-5">
          <Text
            className="text-3xl font-bold tracking-tight"
            style={{ color: colors.text }}
          >
            Personal Info
          </Text>
          <Text
            className="text-sm mt-2 leading-5"
            style={{ color: slate[500] }}
          >
            Update personal info tied to your SkillScan account.
          </Text>
        </View>

        <View
          className={`${uiPatterns.surfaceCardSpacious} mb-5`}
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text
            className={`${uiPatterns.sectionEyebrow} mb-2`}
            style={{ color: slate[400] }}
          >
            ACCOUNT
          </Text>

          <View className="mb-4">
            <Text className="text-sm font-medium mb-2" style={{ color: colors.text }}>
              Username
            </Text>
            <TextInput
              placeholder="Username"
              placeholderTextColor={slate[400]}
              autoCapitalize="none"
              className={uiPatterns.formInput}
              style={{
                backgroundColor: colors.background,
                color: colors.text,
                borderColor: slate[100],
                borderWidth: 1,
              }}
              value={username}
              onChangeText={setUsername}
            />
          </View>

          <View>
            <Text className="text-sm font-medium mb-2" style={{ color: colors.text }}>
              Email
            </Text>
            <TextInput
              placeholder="Email"
              placeholderTextColor={slate[400]}
              autoCapitalize="none"
              keyboardType="email-address"
              className={uiPatterns.formInput}
              style={{
                backgroundColor: colors.background,
                color: colors.text,
                borderColor: slate[100],
                borderWidth: 1,
              }}
              value={email}
              onChangeText={setEmail}
            />
          </View>
        </View>

        <View
          className={`${uiPatterns.surfaceCardSpacious} mb-5`}
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text
            className={`${uiPatterns.sectionEyebrow} mb-2`}
            style={{ color: slate[400] }}
          >
            SECURITY
          </Text>
          <Text className="text-sm leading-5 mb-4" style={{ color: slate[500] }}>
            Change your password without affecting saved resume data or recommendations.
          </Text>

          <Pressable
            onPress={() => setPwModalOpen(true)}
            className={uiPatterns.secondaryButton}
            style={{ backgroundColor: colors.background, borderColor: slate[100], borderWidth: 1 }}
          >
            <Text className="font-semibold text-base" style={{ color: colors.text }}>
              Change Password
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={handleSaveProfile}
          disabled={loading}
          className={`${uiPatterns.ctaButtonInline} ${loading ? 'opacity-60' : ''}`}
          style={[{ backgroundColor: colors.tint }, platformStyles.shadowCardTint]}
        >
          <Text className="text-white font-semibold text-base">
            {loading ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={pwModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closePwModal}
      >
        <View className="flex-1 bg-black/40 justify-center px-6">
          <View
            className={uiPatterns.modalCard}
            style={{ backgroundColor: colors.card }}
          >
            <Text
              className="text-lg font-semibold mb-4"
              style={{ color: colors.text }}
            >
              Change Password
            </Text>

            <Text className="text-sm font-medium mb-2" style={{ color: colors.text }}>
              Current Password
            </Text>
            <TextInput
              placeholder="Current password"
              placeholderTextColor={slate[400]}
              secureTextEntry
              className={`${uiPatterns.formInput} mb-4`}
              style={{
                backgroundColor: colors.background,
                color: colors.text,
                borderColor: slate[100],
                borderWidth: 1,
              }}
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />

            <Text className="text-sm font-medium mb-2" style={{ color: colors.text }}>
              New Password
            </Text>
            <TextInput
              placeholder="New password"
              placeholderTextColor={slate[400]}
              secureTextEntry
              className={`${uiPatterns.formInput} mb-4`}
              style={{
                backgroundColor: colors.background,
                color: colors.text,
                borderColor: slate[100],
                borderWidth: 1,
              }}
              value={newPassword}
              onChangeText={setNewPassword}
            />

            <Text className="text-sm font-medium mb-2" style={{ color: colors.text }}>
              Confirm New Password
            </Text>
            <TextInput
              placeholder="Confirm new password"
              placeholderTextColor={slate[400]}
              secureTextEntry
              className={`${uiPatterns.formInput} mb-5`}
              style={{
                backgroundColor: colors.background,
                color: colors.text,
                borderColor: slate[100],
                borderWidth: 1,
              }}
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={closePwModal}
                disabled={pwLoading}
                className={`flex-1 ${uiPatterns.secondaryButton} ${pwLoading ? 'opacity-60' : ''}`}
                style={{ backgroundColor: colors.background, borderColor: slate[100], borderWidth: 1 }}
              >
                <Text className="font-semibold text-base" style={{ color: colors.text }}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSavePassword}
                disabled={pwLoading}
                className={`flex-1 ${uiPatterns.secondaryButton} ${pwLoading ? 'opacity-60' : ''}`}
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
