import { DesignActionCard } from '@/components/design-action-card';
import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { useTheme } from '@/contexts/ThemeProvider';
import { LAST_FEEDBACK_STORAGE_KEY } from '@/constants/api';
import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { Colors } from '@/constants/theme';
import type { FeedbackData } from '@/types/feedback';
import { buildPriorityActions } from '@/utils/feedback';
import { fetchLatestResume } from '@/utils/resumeUtils';
import { doc, getDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';

function EmptyStateView({ theme }: { theme: 'light' | 'dark' }) {
  const colors = Colors[theme as keyof typeof Colors];
  return (
    <View
      className="flex-1 justify-center items-center px-8"
      style={{ backgroundColor: colors.background }}
    >  
    <View className="w-24 h-24 rounded-full bg-indigo-100 justify-center items-center mb-6">
        <Ionicons
          name="cloud-upload"
          size={40}
          color={colors.tint as string}
        />
      </View>
      <Text
        className="text-2xl font-bold mb-2 text-center"
        style={{ color: colors.text }}
      >
        No Resume Found
      </Text>
      <Text
        className="text-sm leading-[22px] text-center mb-8 max-w-[260px]"
        style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
      >
        Upload your resume to get an instant AI score and job match analysis.
      </Text>
      <TouchableOpacity
        className="flex-row items-center justify-center gap-2 w-full py-4 px-6 rounded-2xl"
        style={[
          { backgroundColor: colors.tint as string },
          platformStyles.shadowCta,
        ]}
        onPress={() => router.push('/(tabs)/upload')}
        activeOpacity={0.9}
      >
        <Ionicons name="scan" size={18} color="#fff" />
        <Text className="text-white text-sm font-semibold">
          Upload & Scan Resume
        </Text>
      </TouchableOpacity>
      <TouchableOpacity className="mt-4 py-2" onPress={() => {}}>
        <Text className="text-xs font-semibold text-tint">
          Import from LinkedIn
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function DashboardView({
  username,
  data,
  theme,
}: {
  username: string;
  data: FeedbackData;
  theme: 'light' | 'dark';
}) {
  const colors = Colors[theme as keyof typeof Colors];
  const borderColor = (colors as any).slate?.[100] ?? '#E2E8F0';
  const rawScore = data.score ?? data.literacy_score;
  const score =
    rawScore != null
      ? Math.min(100, Math.max(0, Number(rawScore)))
      : null;
  const displayScore = score ?? 80;
  const weaknesses = Array.isArray(data.weaknesses) ? data.weaknesses : [];
  const improvements = Array.isArray(data.improvements) ? data.improvements : [];
  const priorityActions = buildPriorityActions(weaknesses, improvements);
  const fixesCount = improvements.length + weaknesses.length;
  const atsPercent =
    data.literacy_score != null
      ? Math.min(100, Math.max(0, Number(data.literacy_score)))
      : Math.min(100, Math.max(0, (score ?? displayScore) + 13));

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: (colors as any).slate?.[50] ?? '#F8FAFC' }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 56, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row justify-between items-center mb-8">
        <View>
          <Text
            className="text-2xl font-bold tracking-tight"
            style={{ color: colors.text }}
          >
            Hello, {username || 'there'}
          </Text>
          <Text
            className="text-sm mt-0.5"
            style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
          >
            Ready to land that job?
          </Text>
        </View>
        <TouchableOpacity
          className="w-11 h-11 rounded-full items-center justify-center"
          style={[
            {
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor,
            },
            platformStyles.shadowButton,
          ]}
        >
          <Ionicons name="notifications" size={22} color={colors.icon} />
          <View
            className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-red-500"
            style={{ borderWidth: 2, borderColor: colors.card }}
          />
        </TouchableOpacity>
      </View>

      <ResumeStrengthCard score={displayScore} />

      <View className="flex-row gap-3 mb-8">
        <View
          className="flex-1 p-5 rounded-2xl"
          style={[
            { backgroundColor: colors.tint as string },
            platformStyles.shadowCardTint,
          ]}
        >
          <View className="w-8 h-8 rounded-lg bg-white/20 items-center justify-center mb-3">
            <Ionicons name="sparkles" size={18} color="#fff" />
          </View>
          <Text className="text-2xl font-bold text-white mb-0.5">
            {fixesCount}
          </Text>
          <Text className="text-xs font-medium text-white/80">
            Fixes Applied
          </Text>
        </View>
        <View
          className="flex-1 p-5 rounded-2xl"
          style={[
            {
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor,
            },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <View
            className="w-8 h-8 rounded-lg items-center justify-center mb-3"
            style={{
              backgroundColor: (colors as any).green?.[100] ?? '#D1FAE5',
            }}
          >
            <Ionicons
              name="search"
              size={18}
              color={(colors as any).green?.[600] ?? '#059669'}
            />
          </View>
          <Text
            className="text-2xl font-bold mb-0.5"
            style={{ color: colors.text }}
          >
            {atsPercent}%
          </Text>
          <Text
            className="text-xs font-medium"
            style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
          >
            ATS Readability
          </Text>
        </View>
      </View>

      <View className="mb-6">
        <View className="flex-row justify-between items-end mb-4">
          <Text
            className="text-lg font-bold"
            style={{ color: colors.text }}
          >
            Priority Actions
          </Text>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: '/feedback',
                params: { feedback: JSON.stringify(data) },
              })
            }
          >
            <Text className="text-xs font-semibold text-tint">View All</Text>
          </TouchableOpacity>
        </View>
        {priorityActions.slice(0, 3).map((item) => (
          <DesignActionCard
            key={item.id}
            title={item.title}
            description={item.description}
            iconType={item.iconType}
            colorClass={item.colorClass}
            onPress={() =>
              router.push({
                pathname: '/feedback',
                params: { feedback: JSON.stringify(data) },
              })
            }
          />
        ))}
        {priorityActions.length === 0 && (
          <Text
            className="text-sm italic py-4"
            style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
          >
            No priority actions. Upload a resume to get feedback.
          </Text>
        )}
      </View>
      <View className="h-8" />
    </ScrollView>
  );
}

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [resumeDataLoading, setResumeDataLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [lastFeedback, setLastFeedback] = useState<FeedbackData | null>(null);
  const [hasHistoryOnly, setHasHistoryOnly] = useState(false);
  // const colorScheme = useColorScheme();
  const { theme, colors } = useTheme();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        setUsername(snap.data().username ?? '');
      }
    })();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (!user?.uid) return;
      setResumeDataLoading(true);

      (async () => {
        try {
          const latest = await fetchLatestResume(user.uid);

          if (latest?.feedback) {
            const parsed = JSON.parse(latest.feedback) as unknown;
            const normalized: FeedbackData = {
              ...(typeof parsed === 'object' && parsed != null ? parsed : {}),
              score:
                (parsed as any)?.score != null
                  ? (parsed as any).score
                  : latest.score,
              strengths: Array.isArray((parsed as any)?.strengths) ? (parsed as any).strengths : undefined,
              weaknesses: Array.isArray((parsed as any)?.weaknesses) ? (parsed as any).weaknesses : undefined,
              improvements: Array.isArray((parsed as any)?.improvements) ? (parsed as any).improvements : undefined,
            };
            const meaningful =
              normalized.literacy_score != null ||
              normalized.score != null ||
              (normalized.improvements?.length ?? 0) > 0 ||
              (normalized.weaknesses?.length ?? 0) > 0;

            if (meaningful) {
              setLastFeedback(normalized);
              setHasHistoryOnly(false);
              return;
            }
          }

          if (latest) {
            setLastFeedback(null);
            setHasHistoryOnly(true);
            return;
          }

          const raw = await AsyncStorage.getItem(LAST_FEEDBACK_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as unknown;
            const normalized: FeedbackData = {
              ...(typeof parsed === 'object' && parsed != null ? parsed : {}),
              strengths: Array.isArray((parsed as any)?.strengths) ? (parsed as any).strengths : undefined,
              weaknesses: Array.isArray((parsed as any)?.weaknesses) ? (parsed as any).weaknesses : undefined,
              improvements: Array.isArray((parsed as any)?.improvements) ? (parsed as any).improvements : undefined,
            };
            setLastFeedback(normalized);
            setHasHistoryOnly(false);
          } else {
            setLastFeedback(null);
            setHasHistoryOnly(false);
          }
        } finally {
  setResumeDataLoading(false);
}
      })();
    }, [user?.uid]),
  );

  if (!loading && !user) {
    return <Redirect href="../login" />;
  }

  if (loading || resumeDataLoading) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.surface }}
      >
        <Text>Loading...</Text>
      </View>
    );
  }

  const hasFeedback =
    lastFeedback &&
    (lastFeedback.literacy_score != null ||
      lastFeedback.score != null ||
      (lastFeedback.improvements?.length ?? 0) > 0 ||
      (lastFeedback.weaknesses?.length ?? 0) > 0);

  return (
    <View
      className="flex-1"
      style={{
        backgroundColor: colors.background,
      }}
    >
      {hasFeedback && lastFeedback ? (
        <DashboardView username={username} data={lastFeedback} theme={theme} />
      ) : hasHistoryOnly ? (
        <View className="flex-1 justify-center items-center px-8" style={{ backgroundColor: colors.background }}>
          <Text className="text-2xl font-bold mb-2 text-center" style={{ color: colors.text }}>
            Welcome back
          </Text>
          <Text className="text-sm leading-[22px] text-center mb-8 max-w-[260px]" style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}>
            You have resume history. Open history, or scan a new resume.
          </Text>
          <TouchableOpacity
            className="flex-row items-center justify-center gap-2 w-full py-4 px-6 rounded-2xl mb-3"
            style={[{ backgroundColor: colors.card }, platformStyles.shadowCta]}
            onPress={() => router.push('/history')}
            activeOpacity={0.9}
          >
            <Ionicons name="time-outline" size={18} color={colors.text} />
            <Text className="text-sm font-semibold" style={{ color: colors.text }}>
              View History
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-row items-center justify-center gap-2 w-full py-4 px-6 rounded-2xl"
            style={[{ backgroundColor: colors.tint as string }, platformStyles.shadowCta]}
            onPress={() => router.push('/(tabs)/upload')}
            activeOpacity={0.9}
          >
            <Ionicons name="scan" size={18} color="#fff" />
            <Text className="text-white text-sm font-semibold">
              Scan New Resume
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <EmptyStateView theme={theme} />
      )}
    </View>
  );
}
