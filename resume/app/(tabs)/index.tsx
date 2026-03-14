import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { LAST_FEEDBACK_STORAGE_KEY } from '@/constants/api';
import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { useTheme } from '@/contexts/ThemeProvider';
import type { FeedbackData } from '@/types/feedback';
import type { Resume } from '@/types/resume';
import { getLatestEditableResumeSession } from '@/utils/latestEditableResume';
import { buildPriorityActions } from '@/utils/feedback';
import { fetchLatestResume } from '@/utils/resumeUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

function normalizeFeedback(raw: unknown, fallbackScore?: number): FeedbackData {
  if (typeof raw !== 'object' || raw == null) {
    return fallbackScore != null ? { score: fallbackScore } : {};
  }

  return {
    ...raw,
    score: (raw as any)?.score != null ? (raw as any).score : fallbackScore,
    strengths: Array.isArray((raw as any)?.strengths) ? (raw as any).strengths : undefined,
    weaknesses: Array.isArray((raw as any)?.weaknesses) ? (raw as any).weaknesses : undefined,
    improvements: Array.isArray((raw as any)?.improvements) ? (raw as any).improvements : undefined,
  };
}

function hasMeaningfulFeedback(data: FeedbackData | null) {
  if (!data) return false;
  return (
    data.literacy_score != null ||
    data.score != null ||
    (data.improvements?.length ?? 0) > 0 ||
    (data.weaknesses?.length ?? 0) > 0
  );
}

function SecondaryActionButton({
  title,
  icon,
  onPress,
  colors,
}: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  return (
    <TouchableOpacity
      className={`${uiPatterns.secondaryButton} flex-row gap-2 mt-2`}
      style={{
        backgroundColor: colors.card,
        borderColor: colors.slate[100],
        borderWidth: 1,
      }}
      onPress={onPress}
      activeOpacity={0.84}
    >
      <Ionicons name={icon} size={18} color={colors.text} />
      <Text className="font-semibold" style={{ color: colors.text }}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function EmptyStateView({ colors }: { colors: ReturnType<typeof useTheme>['colors'] }) {
  return (
    <View
      className="flex-1 justify-center items-center px-8"
      style={{ backgroundColor: colors.background }}
    >
      <View
        className="w-24 h-24 rounded-full justify-center items-center mb-6"
        style={{ backgroundColor: colors.indigo[50] }}
      >
        <Ionicons name="cloud-upload" size={40} color={colors.tint as string} />
      </View>
      <Text className="text-2xl font-bold mb-2 text-center" style={{ color: colors.text }}>
        No Resume Found
      </Text>
      <Text
        className="text-sm leading-[22px] text-center mb-8 max-w-[260px]"
        style={{ color: colors.slate[500] }}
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
        <Text className="text-white text-sm font-semibold">Upload & Scan</Text>
      </TouchableOpacity>
    </View>
  );
}

function ActivityDashboard({
  username,
  latestResume,
  data,
  canEditNow,
  colors,
}: {
  username: string;
  latestResume: Resume;
  data: FeedbackData;
  canEditNow: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  const rawScore = data.score ?? data.literacy_score;
  const score = rawScore != null ? Math.min(100, Math.max(0, Number(rawScore))) : null;
  const weaknesses = Array.isArray(data.weaknesses) ? data.weaknesses : [];
  const improvements = Array.isArray(data.improvements) ? data.improvements : [];
  const topPriority = buildPriorityActions(weaknesses, improvements)[0] ?? null;

  const feedbackParams =
    latestResume.id != null
      ? { pathname: '/feedback' as const, params: { resumeId: latestResume.id } }
      : { pathname: '/feedback' as const, params: { feedback: JSON.stringify(data) } };

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 36, paddingBottom: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-3">
        <Text className="text-2xl font-bold tracking-tight" style={{ color: colors.text }}>
          Hello{username ? `, ${username}` : ''}
        </Text>
        <Text className="text-sm mt-0.5 leading-5" style={{ color: colors.slate[500] }}>
          Here’s the current status of your latest resume.
        </Text>
      </View>

      <ResumeStrengthCard score={score} variant="detail" />

      <View>
        <Text className="text-lg font-bold mb-2" style={{ color: colors.text }}>
          Next Steps
        </Text>
        <TouchableOpacity
          className={`${uiPatterns.ctaButtonInline} flex-row gap-2`}
          style={[
            { backgroundColor: colors.tint as string },
            platformStyles.shadowCardTint,
          ]}
          onPress={() => router.push(canEditNow ? '/resume-editor' : feedbackParams)}
          activeOpacity={0.88}
        >
          <Ionicons
            name={canEditNow ? 'create-outline' : 'document-text-outline'}
            size={18}
            color="#fff"
          />
          <Text className="font-semibold text-white">
            {canEditNow ? 'Edit Resume' : 'View Full Feedback'}
          </Text>
        </TouchableOpacity>

        <SecondaryActionButton
          title={canEditNow ? 'View Full Feedback' : 'Scan New Resume'}
          icon={canEditNow ? 'reader-outline' : 'scan'}
          onPress={() => router.push(canEditNow ? feedbackParams : '/(tabs)/upload')}
          colors={colors}
        />
      </View>

      <Text className="text-lg font-bold mt-3 mb-2" style={{ color: colors.text }}>
        Top Priority
      </Text>

      {topPriority ? (
        <View
          className={uiPatterns.surfaceCard}
          style={{
            backgroundColor: colors.card,
            borderColor: colors.slate[100],
            borderWidth: 1,
          }}
        >
          <Text className="text-sm leading-6" style={{ color: colors.slate[500] }} numberOfLines={3}>
            {topPriority.description}
          </Text>
        </View>
      ) : (
        <Text className="text-sm leading-6" style={{ color: colors.slate[500] }}>
          No major issues are flagged right now.
        </Text>
      )}
    </ScrollView>
  );
}

function ResumeWithoutFeedbackView({
  colors,
}: {
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 36, paddingBottom: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-3">
        <Text className="text-2xl font-bold tracking-tight" style={{ color: colors.text }}>
          Hello
        </Text>
        <Text className="text-sm mt-0.5 leading-5" style={{ color: colors.slate[500] }}>
          Your latest resume does not have actionable feedback ready yet.
        </Text>
      </View>

      <View
        className={uiPatterns.surfaceCardSpacious}
        style={{
          backgroundColor: colors.card,
          borderColor: colors.slate[100],
          borderWidth: 1,
        }}
      >
        <Text className="text-lg font-bold mb-2" style={{ color: colors.text }}>
          Next Steps
        </Text>
        <Text className="text-sm leading-6 mb-5" style={{ color: colors.slate[500] }}>
          Run a fresh scan to generate resume strength and editing suggestions.
        </Text>
        <TouchableOpacity
          className={`${uiPatterns.ctaButtonInline} flex-row gap-2`}
          style={[
            { backgroundColor: colors.tint as string },
            platformStyles.shadowCardTint,
          ]}
          onPress={() => router.push('/(tabs)/upload')}
          activeOpacity={0.88}
        >
          <Ionicons name="scan" size={18} color="#fff" />
          <Text className="font-semibold text-white">Scan Resume</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [resumeDataLoading, setResumeDataLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [lastFeedback, setLastFeedback] = useState<FeedbackData | null>(null);
  const [latestResume, setLatestResume] = useState<Resume | null>(null);
  const { colors } = useTheme();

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
          setLatestResume(latest);

          if (latest?.feedback) {
            const parsed = JSON.parse(latest.feedback) as unknown;
            const normalized = normalizeFeedback(parsed, latest.score);

            if (hasMeaningfulFeedback(normalized)) {
              setLastFeedback(normalized);
              return;
            }
          }

          const raw = await AsyncStorage.getItem(LAST_FEEDBACK_STORAGE_KEY);
          if (raw && !latest) {
            const parsed = JSON.parse(raw) as unknown;
            setLastFeedback(normalizeFeedback(parsed));
          } else {
            setLastFeedback(null);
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
        <Text style={{ color: colors.slate[500] }}>Loading activity...</Text>
      </View>
    );
  }

  const latestEditableSession = getLatestEditableResumeSession();
  const canEditNow = Boolean(
    latestResume?.id &&
      latestEditableSession?.resumeId &&
      latestEditableSession.resumeId === latestResume.id &&
      latestEditableSession.uri &&
      latestEditableSession.name &&
      latestEditableSession.type
  );

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      {latestResume && hasMeaningfulFeedback(lastFeedback) ? (
        <ActivityDashboard
          username={username}
          latestResume={latestResume}
          data={lastFeedback as FeedbackData}
          canEditNow={canEditNow}
          colors={colors}
        />
      ) : latestResume ? (
        <ResumeWithoutFeedbackView colors={colors} />
      ) : (
        <EmptyStateView colors={colors} />
      )}
    </View>
  );
}
