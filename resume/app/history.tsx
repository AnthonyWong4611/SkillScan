import { auth } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { useTheme } from '@/contexts/ThemeProvider';
import { fetchResumes } from '@/utils/resumeUtils';
import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import type { Resume } from '@/types/resume';

export default function HistoryScreen() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const router = useRouter();
  const user = auth.currentUser;
  const { colors } = useTheme();
  const slate = colors.slate ?? {};

  useEffect(() => {
    if (!user) return;
    fetchResumes(user.uid).then(setResumes);
  }, [user]);

  if (!resumes.length) {
    return (
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: colors.background }}
      >
        <Text style={{ color: colors.text }}>No resumes analyzed yet.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 24 }}
    >
      {resumes.map((resume) => (
        <TouchableOpacity
          key={resume.id}
          className="p-4 rounded-xl mb-3 border"
          style={[
            {
              backgroundColor: colors.card,
              borderColor: slate[100] ?? '#E2E8F0',
            },
            platformStyles.shadowCardSubtle,
          ]}
          onPress={() =>
            router.push({
              pathname: '/feedback',
              params: { resumeId: resume.id },
            })
          }
        >
          <Text className="font-semibold" style={{ color: colors.text }}>
            {resume.fileName}
          </Text>
          <Text
            className="text-sm mt-1"
            style={{ color: slate[500] ?? '#64748B' }}
          >
            Score: {resume.score ?? '\u2014'}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
