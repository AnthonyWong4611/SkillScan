import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { ThemedText } from '@/components/themed-text';
import {
  JOB_RECOMMENDATIONS_ENDPOINT,
  LAST_FEEDBACK_STORAGE_KEY,
} from '@/constants/api';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { FeedbackData, PriorityAction } from '@/types/feedback';
import type { JobRecommendation } from '@/types/jobs';
import { auth, db } from '@/constants/firebase';
import {
  getLatestEditableResumeSession,
  setLatestEditableResumeSession,
} from '@/utils/latestEditableResume';
import {
  buildEditableSuggestions,
  buildSuggestionsEmailBody,
} from '@/utils/resumeEditor';
import { buildPriorityActions } from '@/utils/feedback';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { doc, getDoc } from 'firebase/firestore';

const iconBgByColorClass: Record<PriorityAction['colorClass'], string> = {
  red: '#FEE2E2',
  amber: '#FEF3C7',
  blue: '#DBEAFE',
};

type MergedPriorityItem = {
  id: string;
  title: string;
  detail: string;
  iconType: PriorityAction['iconType'];
  colorClass: PriorityAction['colorClass'];
};

function ActionCard({
  item,
  expanded,
  cardBg,
  borderColor,
  textColor,
  chevronColor,
  onToggle,
}: {
  item: MergedPriorityItem;
  expanded: boolean;
  cardBg: string;
  borderColor: string;
  textColor: string;
  chevronColor: string;
  onToggle: () => void;
}) {
  const iconName =
    item.iconType === 'warning'
      ? 'warning'
      : item.iconType === 'bulb'
        ? 'bulb-outline'
        : 'create-outline';
  const iconBg = iconBgByColorClass[item.colorClass];

  return (
    <View
      className="rounded-2xl mb-3"
      style={[
        {
          backgroundColor: cardBg,
          borderWidth: 1,
          borderColor,
        },
        platformStyles.shadowCardSubtle,
      ]}
    >
      <View className="flex-row items-center p-4">
        <View
          className="w-10 h-10 rounded-xl items-center justify-center mr-3"
          style={{ backgroundColor: iconBg }}
        >
          <Ionicons name={iconName as any} size={20} color="#1a1a1a" />
        </View>
        <View className="flex-1">
          <Text className="text-[15px] font-semibold" style={{ color: textColor }}>
            {item.title}
          </Text>
        </View>
        <TouchableOpacity onPress={onToggle} activeOpacity={0.8} className="flex-row items-center">
          <Text className="text-xs font-semibold mr-1.5" style={{ color: '#1D4ED8' }}>
            {expanded ? 'Hide' : 'See more'}
          </Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={chevronColor} />
        </TouchableOpacity>
      </View>

      {expanded && (
        <View className="px-4 pb-4">
          <Text className="text-sm leading-[20px]" style={{ color: textColor }}>
            {item.detail}
          </Text>
        </View>
      )}
    </View>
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

export default function FeedbackScreen() {
  const { feedback, resumeId, jobs, uri, name, type } = useLocalSearchParams<{
    feedback?: string;
    resumeId?: string;
    jobs?: string;
    uri?: string;
    name?: string;
    type?: string;
  }>();
  const [loadedFeedback, setLoadedFeedback] = React.useState<string | null>(
    feedback ?? null
  );
  const [jobRecommendations, setJobRecommendations] = React.useState<JobRecommendation[]>(
    parseJobs(jobs)
  );
  const [expandedActionId, setExpandedActionId] = React.useState<string | null>(null);
  const jobsFallbackFetchedRef = React.useRef<string | null>(null);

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
    void loadFromFirestore();
  }, [resumeId]);

  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  let data: FeedbackData = {};
  try {
    data = loadedFeedback ? JSON.parse(loadedFeedback) : {};
  } catch {
    data = { overall: 'Invalid response format.' };
  }

  const rawScore = data.literacy_score ?? data.score;
  const score = rawScore != null ? Math.min(100, Math.max(0, Number(rawScore))) : undefined;
  const overall = data.overall ?? 'No overall assessment provided.';
  const strengths = data.strengths ?? [];
  const weaknesses = data.weaknesses ?? [];
  const hasError = !!data.error;

  const cardBg = colors.card;
  const surfaceBg = colors.surface ?? colors.background;
  const borderColor = (colors as any).slate?.[100] ?? '#E2E8F0';
  const editableSuggestions = React.useMemo(
    () => buildEditableSuggestions(data),
    [data]
  );
  const latestEditableSession = getLatestEditableResumeSession();
  const canEditNow = Boolean(
    latestEditableSession?.uri &&
      latestEditableSession?.name &&
      latestEditableSession?.type &&
      ((resumeId && latestEditableSession.resumeId === resumeId) ||
        (!resumeId && uri && latestEditableSession.uri === uri))
  );

  const mergedPriorityActions = React.useMemo(
    () =>
      buildPriorityActions(weaknesses, data.improvements ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        detail: item.description,
        iconType: item.iconType,
        colorClass: item.colorClass,
      })),
    [data.improvements, weaknesses]
  );

  const sendSuggestionsEmail = React.useCallback(() => {
    const recipient = auth.currentUser?.email ?? '';
    const subject = encodeURIComponent(`SkillScan suggestions for ${name ?? 'your resume'}`);
    const body = encodeURIComponent(buildSuggestionsEmailBody(data, editableSuggestions));
    void openExternalUrl(`mailto:${encodeURIComponent(recipient)}?subject=${subject}&body=${body}`);
  }, [data, editableSuggestions, name]);

  useEffect(() => {
    if (!loadedFeedback || !uri || !name || !type) return;

    setLatestEditableResumeSession({
      resumeId,
      uri,
      name,
      type,
      feedback: loadedFeedback,
      suggestions: editableSuggestions,
      updatedAt: Date.now(),
    });
  }, [editableSuggestions, loadedFeedback, name, resumeId, type, uri]);

  useEffect(() => {
    if (!feedback) return;

    let parsed: FeedbackData;
    try {
      parsed = JSON.parse(feedback);
    } catch {
      return;
    }

    const hasScore = parsed.literacy_score != null || parsed.score != null;
    const hasImprovements = (parsed.improvements?.length ?? 0) > 0;
    const hasWeaknesses = (parsed.weaknesses?.length ?? 0) > 0;

    if (!parsed.error && (hasScore || hasImprovements || hasWeaknesses)) {
      void AsyncStorage.setItem(LAST_FEEDBACK_STORAGE_KEY, feedback);
    }
  }, [feedback]);

  useEffect(() => {
    const fetchJobsFallback = async () => {
      if (!loadedFeedback) return;
      if (jobsFallbackFetchedRef.current === loadedFeedback) return;
      if (jobRecommendations.length > 0) {
        jobsFallbackFetchedRef.current = loadedFeedback;
        return;
      }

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

        jobsFallbackFetchedRef.current = loadedFeedback;
        if (!response.ok) return;
        const payload = await response.json().catch(() => ({}));
        if (Array.isArray(payload?.recommendations)) {
          setJobRecommendations(payload.recommendations as JobRecommendation[]);
        }
      } catch {
        jobsFallbackFetchedRef.current = loadedFeedback;
      }
    };

    void fetchJobsFallback();
  }, [loadedFeedback, jobRecommendations.length]);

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
          <View className="rounded-2xl p-4 mb-4 bg-red-100">
            <ThemedText className="text-sm">{data.error}</ThemedText>
          </View>
        )}

        <ResumeStrengthCard
          score={score ?? null}
          variant="detail"
          overall={overall}
          improvementsCount={(data.improvements ?? []).length}
        />

        {mergedPriorityActions.length > 0 && (
          <View className="mb-5">
            <ThemedText type="subtitle" className="mb-3">
              Priority actions
            </ThemedText>
            {mergedPriorityActions.map((item) => (
              <ActionCard
                key={item.id}
                item={item}
                expanded={expandedActionId === item.id}
                cardBg={cardBg}
                borderColor={borderColor}
                textColor={colors.text}
                chevronColor={colors.icon}
                onToggle={() =>
                  setExpandedActionId((current) => (current === item.id ? null : item.id))
                }
              />
            ))}
          </View>
        )}

        {strengths.length > 0 && (
          <View
            className={`${uiPatterns.surfaceCard} mb-4`}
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
            className={`${uiPatterns.surfaceCard} mb-4`}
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

        <View className="flex-row gap-3 mb-4">
          <TouchableOpacity
            className={`${uiPatterns.ctaButtonInline} flex-1`}
            style={{ backgroundColor: colors.tint }}
            onPress={sendSuggestionsEmail}
          >
            <Text
              className="font-semibold text-center"
              style={{
                color: colorScheme === 'dark' ? '#11181C' : '#fff',
              }}
            >
              Email me these suggestions
            </Text>
          </TouchableOpacity>
          {canEditNow ? (
            <TouchableOpacity
              className={`${uiPatterns.ctaButtonInline} flex-1 bg-transparent border border-slate-500`}
              onPress={() => router.push('/resume-editor')}
            >
              <ThemedText type="defaultSemiBold">Edit now</ThemedText>
            </TouchableOpacity>
          ) : null}
        </View>

        <View
          className={`${uiPatterns.surfaceCard} mb-4 border border-slate-100`}
          style={[{ backgroundColor: cardBg }, platformStyles.shadowCardSubtle]}
        >
          <ThemedText type="subtitle" className="mb-1.5">
            Recommended jobs
          </ThemedText>
          <ThemedText className="text-sm mb-3" style={{ color: colors.icon }}>
            Matches related to this resume.
          </ThemedText>
          {jobRecommendations.length > 0 ? (
            jobRecommendations.slice(0, 10).map((job) => (
              <TouchableOpacity
                key={job.id}
                className={`flex-row items-center ${uiPatterns.nestedSurface} mb-2`}
                style={{ backgroundColor: surfaceBg }}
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
                    <Ionicons
                      name="briefcase-outline"
                      size={18}
                      color={colors.indigo[600]}
                    />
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

                <Ionicons name="chevron-forward" size={18} color={colors.icon} />
              </TouchableOpacity>
            ))
          ) : (
            <View className={uiPatterns.nestedSurface} style={{ backgroundColor: surfaceBg }}>
              <ThemedText className="text-sm" style={{ color: colors.icon }}>
                No job recommendations yet for this resume.
              </ThemedText>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
