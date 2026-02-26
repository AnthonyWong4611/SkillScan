import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { ThemedText } from '@/components/themed-text';
import { JOB_RECOMMENDATIONS_ENDPOINT, LAST_FEEDBACK_STORAGE_KEY } from '@/constants/api';
import { platformStyles } from '@/constants/platform-styles';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { FeedbackData, PriorityAction } from '@/types/feedback';
import type { JobRecommendation } from '@/types/jobs';
import { buildPriorityActions } from '@/utils/feedback';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import { Alert, Image, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '@/constants/firebase';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { auth , db } from '@/constants/firebase';
import { doc, getDoc } from 'firebase/firestore';

const iconBgByColorClass: Record<PriorityAction['colorClass'], string> = {
  red: '#FEE2E2',
  amber: '#FEF3C7',
  blue: '#DBEAFE',
};

function ActionCard({
  item,
  cardBg,
  textColor,
  descColor,
  chevronColor,
  onPress,
}: {
  item: PriorityAction;
  cardBg: string;
  textColor: string;
  descColor: string;
  chevronColor: string;
  onPress?: () => void;
}) {
  const iconName =
    item.iconType === 'warning'
      ? 'warning'
      : item.iconType === 'bulb'
        ? 'bulb-outline'
        : 'create-outline';
  const iconBg = iconBgByColorClass[item.colorClass];
  return (
    <TouchableOpacity
      className="flex-row items-center p-4 rounded-2xl mb-3 border border-slate-100"
      style={[{ backgroundColor: cardBg }, platformStyles.shadowCardSubtle]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View
        className="w-10 h-10 rounded-xl items-center justify-center mr-3"
        style={{ backgroundColor: iconBg }}
      >
        <Ionicons name={iconName as any} size={20} color="#1a1a1a" />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold mb-0.5" style={{ color: textColor }}>
          {item.title}
        </Text>
        <Text
          className="text-xs leading-[18px]"
          style={{ color: descColor }}
          numberOfLines={2}
        >
          {item.description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={chevronColor} />
    </TouchableOpacity>
  );
}

function parseJobs(raw: string | undefined): JobRecommendation[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildJobQuery(data: FeedbackData): string {
  const strengths = Array.isArray(data.strengths) ? data.strengths : [];
  const improvements = Array.isArray(data.improvements) ? data.improvements : [];
  const base = [data.overall, strengths[0], improvements[0]]
    .filter((part) => typeof part === 'string' && part.trim().length > 0)
    .join(' ')
    .trim();
  if (!base) return 'professional roles';
  return base.slice(0, 180);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

async function openExternalUrl(url: string) {
  const target = (url || '').trim();
  if (!target) {
    Alert.alert('Invalid link', 'This job link is missing.');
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
    Alert.alert('Link error', 'Unable to open this job link right now.');
  }
}

export default function FeedbackScreen() {
  const { feedback, resumeId, jobs } = useLocalSearchParams<{
    feedback?: string;
    resumeId?: string;
    jobs?: string;
  }>();
  const [loadedFeedback, setLoadedFeedback] = React.useState<string | null>(
    feedback ?? null
  );
  const [jobRecommendations, setJobRecommendations] = React.useState<JobRecommendation[]>(
    parseJobs(jobs)
  );

  useEffect(() => {
    const loadFromFirestore = async () => {
      if (!resumeId) return;
      const user = auth.currentUser;
      if (!user) return;
      const snap = await getDoc(
        doc(db, 'users', user.uid, 'resumes', resumeId)
      );
      if (snap.exists()) {
        const saved = snap.data();
        if (saved.feedback) {
          setLoadedFeedback(saved.feedback);
        }
        if (Array.isArray(saved.jobRecommendations)) {
          setJobRecommendations(saved.jobRecommendations as JobRecommendation[]);
        }
      }
    };
    loadFromFirestore();
  }, [resumeId]);
  
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  let data: FeedbackData = {};
  try {
    data = loadedFeedback ? JSON.parse(loadedFeedback) : {};
  } catch {
    data = { overall: 'Invalid response format.' };
  }

  const score = data.score != null ? Math.min(100, Math.max(0, data.score)) : undefined;
  const overall = data.overall ?? 'No overall assessment provided.';
  const strengths = data.strengths ?? [];
  const weaknesses = data.weaknesses ?? [];
  const improvements = data.improvements ?? [];
  const rewriteExample = data.rewrite_example;
  const hasError = !!data.error;
  const priorityActions = buildPriorityActions(weaknesses, improvements);

  const cardBg = colors.card;
  const surfaceBg = colors.surface ?? colors.background;

  useEffect(() => {
    if (!feedback) return;

    let parsed: FeedbackData;
    try {
      parsed = JSON.parse(feedback);
    } catch {
      return;
    }

    const hasScore = parsed.score != null;
    const hasImprovements = (parsed.improvements?.length ?? 0) > 0;
    const hasWeaknesses = (parsed.weaknesses?.length ?? 0) > 0;

    if (!parsed.error && (hasScore || hasImprovements || hasWeaknesses)) {
      AsyncStorage.setItem(LAST_FEEDBACK_STORAGE_KEY, feedback);
    }
  }, [feedback]);

  useEffect(() => {
    const fetchJobsFallback = async () => {
      const hasJobs = jobRecommendations.length > 0;
      const logosMissing =
        hasJobs && jobRecommendations.every((job) => !job.logoUrl || job.logoUrl.length === 0);
      if (hasJobs && !logosMissing) return;
      if (!loadedFeedback) return;

      let parsed: FeedbackData = {};
      try {
        parsed = JSON.parse(loadedFeedback);
      } catch {
        return;
      }

      try {
        const response = await fetch(JOB_RECOMMENDATIONS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: buildJobQuery(parsed),
            targetRoles: toStringArray(parsed.target_roles),
            roleKeywords: toStringArray(parsed.role_keywords),
            resultsPerPage: 8,
          }),
        });

        if (!response.ok) return;
        const payload = await response.json().catch(() => ({}));
        if (Array.isArray(payload?.recommendations)) {
          setJobRecommendations(payload.recommendations as JobRecommendation[]);
        }
      } catch {
        // Non-blocking fallback; keep the feedback page usable.
      }
    };

    fetchJobsFallback();
  }, [jobRecommendations, loadedFeedback]);

  return (
    <View className="flex-1" style={{ backgroundColor: surfaceBg }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
        showsVerticalScrollIndicator
        bounces
        keyboardShouldPersistTaps="handled"
      >
        {hasError && (
          <View className="p-3 rounded-xl mb-4 bg-red-100">
            <ThemedText className="text-sm">{data.error}</ThemedText>
          </View>
        )}

        <ResumeStrengthCard
          score={score ?? null}
          variant="detail"
          overall={overall}
          improvementsCount={improvements.length}
        />

        {priorityActions.length > 0 && (
          <View className="mb-5">
            <ThemedText type="subtitle" className="mb-3">
              Priority actions
            </ThemedText>
            {priorityActions.map((item) => (
              <ActionCard
                key={item.id}
                item={item}
                cardBg={cardBg}
                textColor={colors.text}
                descColor={colors.icon}
                chevronColor={colors.icon}
              />
            ))}
          </View>
        )}

        {strengths.length > 0 && (
          <View
            className="rounded-2xl p-4 mb-4"
            style={[{ backgroundColor: cardBg }, platformStyles.shadowFileCard]}
          >
            <ThemedText type="subtitle" className="mb-2.5">
              Strengths
            </ThemedText>
            {strengths.map((s: string, i: number) => (
              <View key={i} className="flex-row mb-2 pl-1">
                <ThemedText className="text-base leading-6 mr-2">•</ThemedText>
                <ThemedText className="flex-1 text-base leading-6">{s}</ThemedText>
              </View>
            ))}
          </View>
        )}

        {weaknesses.length > 0 && (
          <View
            className="rounded-2xl p-4 mb-4"
            style={[{ backgroundColor: cardBg }, platformStyles.shadowFileCard]}
          >
            <ThemedText type="subtitle" className="mb-2.5">
              Weaknesses
            </ThemedText>
            {weaknesses.map((w: string, i: number) => (
              <View key={i} className="flex-row mb-2 pl-1">
                <ThemedText className="text-base leading-6 mr-2">•</ThemedText>
                <ThemedText className="flex-1 text-base leading-6">{w}</ThemedText>
              </View>
            ))}
          </View>
        )}

        {rewriteExample && (
          <View
            className="rounded-2xl p-4 mb-4"
            style={[{ backgroundColor: cardBg }, platformStyles.shadowFileCard]}
          >
            <ThemedText type="subtitle" className="mb-2.5">
              Rewritten bullet example
            </ThemedText>
            <ThemedText className="text-base leading-6">{rewriteExample}</ThemedText>
          </View>
        )}

        <View
          className="rounded-2xl p-4 mb-4"
          style={[{ backgroundColor: cardBg }, platformStyles.shadowFileCard]}
        >
          <ThemedText type="subtitle" className="mb-2.5">
            Recommended jobs
          </ThemedText>
          {jobRecommendations.length > 0 ? (
            jobRecommendations.slice(0, 10).map((job) => (
              <TouchableOpacity
                key={job.id}
                className="flex-row items-center rounded-xl p-3 mb-2.5 border border-slate-100"
                onPress={() => {
                  void openExternalUrl(job.applyUrl);
                }}
                activeOpacity={0.85}
              >
                {job.logoUrl ? (
                  <Image
                    source={{ uri: job.logoUrl }}
                    className="w-11 h-11 rounded-lg mr-3"
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    className="w-11 h-11 rounded-lg mr-3 items-center justify-center"
                    style={{ backgroundColor: '#EEF2FF' }}
                  >
                    <Ionicons name="briefcase-outline" size={18} color="#3730A3" />
                  </View>
                )}

                <View className="flex-1">
                  <ThemedText type="defaultSemiBold" numberOfLines={1}>
                    {job.title}
                  </ThemedText>
                  <ThemedText className="text-xs mt-0.5" style={{ color: colors.icon }}>
                    {job.company}
                    {job.location ? ` • ${job.location}` : ''}
                  </ThemedText>
                </View>

                <Ionicons name="open-outline" size={18} color={colors.icon} />
              </TouchableOpacity>
            ))
          ) : (
            <ThemedText className="text-sm" style={{ color: colors.icon }}>
              No job recommendations yet for this resume.
            </ThemedText>
          )}
        </View>

        <View className="flex-row gap-3 mt-6">
          <TouchableOpacity
            className="py-3.5 px-5 rounded-xl items-center min-w-[120px]"
            style={{ backgroundColor: colors.tint }}
            onPress={() => router.push('/(tabs)/upload')}
          >
            <Text
              className="font-semibold"
              style={{
                color: colorScheme === 'dark' ? '#11181C' : '#fff',
              }}
            >
              Upload another
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="py-3.5 px-5 rounded-xl items-center min-w-[120px] bg-transparent border border-slate-500"
            onPress={() => router.push('/(tabs)')}
          >
            <ThemedText type="defaultSemiBold">Home</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
