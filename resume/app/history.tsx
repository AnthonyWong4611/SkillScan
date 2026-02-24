import { auth } from '@/constants/firebase';
import { fetchResumes } from '@/utils/resumeUtils';
import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import type { Resume } from '@/types/resume';

export default function HistoryScreen() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const router = useRouter();
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    fetchResumes(user.uid).then(setResumes);
  }, [user]);

  if (!resumes.length) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text>No resumes analyzed yet.</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 p-6">
      {resumes.map((resume) => (
        <TouchableOpacity
          key={resume.id}
          className="p-4 rounded-xl mb-3 bg-white border border-slate-100"
          onPress={() =>
            router.push({
              pathname: '/feedback',
              params: { resumeId: resume.id },
            })
          }
        >
          <Text className="font-semibold">{resume.fileName}</Text>
          <Text className="text-sm text-gray-500">
            Score: {resume.score ?? '—'}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}