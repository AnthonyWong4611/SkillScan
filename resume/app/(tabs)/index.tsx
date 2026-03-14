import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { LAST_FEEDBACK_STORAGE_KEY } from '@/constants/api';
import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { useTheme } from '@/contexts/ThemeProvider';
import type { FeedbackData } from '@/types/feedback';
import type { JobRecommendation } from '@/types/jobs';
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
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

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

function getSuggestionItems(data: FeedbackData): string[] {
  if (Array.isArray(data.improvements) && data.improvements.length > 0) {
    return data.improvements.filter((item): item is string => typeof item === 'string');
  }
  if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
    return data.suggestions.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

function getRewriteSuggestion(data: FeedbackData): string | null {
  if (typeof data.rewrite_example === 'string' && data.rewrite_example.trim().length > 0) {
    return data.rewrite_example.trim();
  }
  if (typeof data.rewritten_bullet === 'string' && data.rewritten_bullet.trim().length > 0) {
    return data.rewritten_bullet.trim();
  }
  if (
    data.rewritten_bullet &&
    typeof data.rewritten_bullet === 'object' &&
    typeof data.rewritten_bullet.improved === 'string' &&
    data.rewritten_bullet.improved.trim().length > 0
  ) {
    return data.rewritten_bullet.improved.trim();
  }
  return null;
}

async function openExternalUrl(url: string) {
  const target = (url || '').trim();
  if (!target) {
    Alert.alert('Invalid link', 'This link is missing.');
    return;
  }
  try {
    const supported = await Linking.canOpenURL(target);
    if (!supported) {
      Alert.alert('Cannot open link', 'No app is available to open this URL on this device.');
      return;
    }
    await Linking.openURL(target);
  } catch (error) {
    console.error('Failed to open external URL:', target, error);
    Alert.alert('Link error', 'Unable to open this link right now.');
  }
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
        style={[{ backgroundColor: colors.tint as string }, platformStyles.shadowCta]}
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
  jobRecommendations,
}: {
  username: string;
  latestResume: Resume;
  data: FeedbackData;
  canEditNow: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
  jobRecommendations: JobRecommendation[];
}) {
  const rawScore = data.score ?? data.literacy_score;
  const score = rawScore != null ? Math.min(100, Math.max(0, Number(rawScore))) : null;
  const weaknesses = Array.isArray(data.weaknesses) ? data.weaknesses : [];
  const improvements = Array.isArray(data.improvements) ? data.improvements : [];
  const priorityActions = buildPriorityActions(weaknesses, improvements);
  const topPriority = priorityActions[0] ?? null;
  const suggestionItems = getSuggestionItems(data);
  const rewriteSuggestion = getRewriteSuggestion(data);
  const actionSuggestionCount =
    priorityActions.length + suggestionItems.slice(0, 6).length + (rewriteSuggestion ? 1 : 0);
  const fallbackScore = score ?? 80;
  const atsPercent =
    data.literacy_score != null
      ? Math.min(100, Math.max(0, Number(data.literacy_score)))
      : Math.min(100, Math.max(0, fallbackScore + 13));

  const feedbackParams =
    latestResume.id != null
      ? { pathname: '/feedback' as const, params: { resumeId: latestResume.id } }
      : { pathname: '/feedback' as const, params: { feedback: JSON.stringify(data) } };

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 36, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-3">
        <Text className="text-2xl font-bold tracking-tight" style={{ color: colors.text }}>
          Hello{username ? `, ${username}` : ''}
        </Text>
        <Text className="text-sm mt-0.5 leading-5" style={{ color: colors.slate[500] }}>
          Here&apos;s the current status of your latest resume.
        </Text>
      </View>

      <ResumeStrengthCard score={score} variant="detail" />

      <View className="flex-row gap-3 mb-6">
        <TouchableOpacity
          className="flex-1 p-5 rounded-2xl"
          style={[{ backgroundColor: colors.tint as string }, platformStyles.shadowCardTint]}
          onPress={() => router.push(feedbackParams)}
          activeOpacity={0.9}
        >
          <View className="w-8 h-8 rounded-lg bg-white/20 items-center justify-center mb-3">
            <Ionicons name="sparkles" size={18} color="#fff" />
          </View>
          <Text className="text-2xl font-bold text-white mb-0.5">{actionSuggestionCount}</Text>
          <Text className="text-xs font-medium text-white/80">Actions & Suggestions</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 p-5 rounded-2xl"
          style={[
            {
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.slate[100],
            },
            platformStyles.shadowCardSubtle,
          ]}
          onPress={() => router.push(feedbackParams)}
          activeOpacity={0.9}
        >
          <View
            className="w-8 h-8 rounded-lg items-center justify-center mb-3"
            style={{ backgroundColor: colors.green?.[100] ?? '#D1FAE5' }}
          >
            <Ionicons name="search" size={18} color={colors.green?.[600] ?? '#059669'} />
          </View>
          <Text className="text-2xl font-bold mb-0.5" style={{ color: colors.text }}>
            {atsPercent}%
          </Text>
          <Text className="text-xs font-medium" style={{ color: colors.slate[500] }}>
            ATS Readability
          </Text>
        </TouchableOpacity>
      </View>

      <View className="mb-6">
        <Text className="text-lg font-bold mb-2" style={{ color: colors.text }}>
          Next Steps
        </Text>
        <TouchableOpacity
          className={`${uiPatterns.ctaButtonInline} flex-row gap-2`}
          style={[{ backgroundColor: colors.tint as string }, platformStyles.shadowCardTint]}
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

      <Text className="text-lg font-bold mb-2" style={{ color: colors.text }}>
        Top Priority
      </Text>

      {topPriority ? (
        <View
          className={`${uiPatterns.surfaceCard} mb-6`}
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
        <Text className="text-sm leading-6 mb-6" style={{ color: colors.slate[500] }}>
          No major issues are flagged right now.
        </Text>
      )}

      <View
        className="rounded-[20px] p-5 mb-6"
        style={[
          {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.slate[100],
          },
          platformStyles.shadowCardSubtle,
        ]}
      >
        <Text className="text-lg font-bold mb-1.5" style={{ color: colors.text }}>
          Recommended jobs
        </Text>
        <Text className="text-sm mb-3" style={{ color: colors.slate[500] }}>
          Matches related to this resume.
        </Text>
        {jobRecommendations.length > 0 ? (
          jobRecommendations.slice(0, 10).map((job) => (
            <TouchableOpacity
              key={job.id}
              className="flex-row items-center rounded-2xl mb-2 p-3"
              style={{ backgroundColor: colors.slate[50] }}
              onPress={() => {
                void openExternalUrl(job.applyUrl);
              }}
              activeOpacity={0.85}
            >
              {job.logoUrl ? (
                <Image
                  source={{ uri: job.logoUrl }}
                  className="w-10 h-10 rounded-xl mr-3"
                  resizeMode="cover"
                />
              ) : (
                <View
                  className="w-10 h-10 rounded-xl mr-3 items-center justify-center"
                  style={{ backgroundColor: colors.indigo[50] }}
                >
                  <Ionicons name="briefcase-outline" size={18} color={colors.indigo[600]} />
                </View>
              )}

              <View className="flex-1">
                <Text
                  className="text-sm font-semibold"
                  style={{ color: colors.text }}
                  numberOfLines={1}
                >
                  {job.title}
                </Text>
                <Text className="text-xs mt-0.5" style={{ color: colors.slate[500] }}>
                  {job.company}
                  {job.location ? ` • ${job.location}` : ''}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={18} color={colors.icon} />
            </TouchableOpacity>
          ))
        ) : (
          <View className="rounded-2xl p-3" style={{ backgroundColor: colors.slate[50] }}>
            <Text className="text-sm" style={{ color: colors.slate[500] }}>
              No job recommendations yet for this resume.
            </Text>
          </View>
        )}
      </View>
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
          style={[{ backgroundColor: colors.tint as string }, platformStyles.shadowCardTint]}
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
  const [lastJobRecommendations, setLastJobRecommendations] = useState<JobRecommendation[]>([]);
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
          setLastJobRecommendations(
            Array.isArray(latest?.jobRecommendations) ? latest.jobRecommendations : [],
          );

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
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: colors.surface }}>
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
      latestEditableSession.type,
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
          jobRecommendations={lastJobRecommendations}
        />
      ) : latestResume ? (
        <ResumeWithoutFeedbackView colors={colors} />
      ) : (
        <EmptyStateView colors={colors} />
      )}
    </View>
  );
}
