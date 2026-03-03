import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { ThemedText } from '@/components/themed-text';
import {
  APPLY_FIXES_ENDPOINT,
  JOB_RECOMMENDATIONS_ENDPOINT,
  LAST_FEEDBACK_STORAGE_KEY,
} from '@/constants/api';
import { platformStyles } from '@/constants/platform-styles';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { FeedbackData, PriorityAction } from '@/types/feedback';
import type { JobRecommendation } from '@/types/jobs';
import { buildPriorityActions } from '@/utils/feedback';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import {
  Alert,
  Image,
  Linking,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '@/constants/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { getSourceUploadFile } from '@/utils/pendingUpload';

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
  suggestionText?: string;
};

function ActionCard({
  item,
  expanded,
  checked,
  applied,
  cardBg,
  textColor,
  chevronColor,
  onToggle,
  onToggleChecked,
}: {
  item: MergedPriorityItem;
  expanded: boolean;
  checked: boolean;
  applied: boolean;
  cardBg: string;
  textColor: string;
  chevronColor: string;
  onToggle: () => void;
  onToggleChecked: () => void;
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
      className="rounded-2xl mb-3 border border-slate-100"
      style={[{ backgroundColor: cardBg }, platformStyles.shadowCardSubtle]}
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
          <TouchableOpacity
            className="flex-row items-center mt-3 px-3 py-2 rounded-lg"
            style={{
              backgroundColor: checked || applied ? '#16A34A' : '#F8FAFC',
              borderWidth: 1,
              borderColor: checked || applied ? '#16A34A' : '#CBD5E1',
            }}
            onPress={onToggleChecked}
            activeOpacity={0.85}
            disabled={applied}
          >
            <View
              className="w-5 h-5 rounded border items-center justify-center mr-2"
              style={{
                borderColor: checked || applied ? '#1D4ED8' : '#94A3B8',
                backgroundColor: checked || applied ? '#1D4ED8' : '#FFFFFF',
              }}
            >
              {(checked || applied) && <Ionicons name="checkmark" size={13} color="#fff" />}
            </View>
            <Text
              className="text-sm font-medium"
              style={{ color: checked || applied ? '#FFFFFF' : textColor }}
            >
              {applied ? 'Added to resume changes' : 'Add change to resume'}
            </Text>
          </TouchableOpacity>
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

function getSuggestionText(data: FeedbackData): string[] {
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

  const rawScore = data.literacy_score ?? data.score;
  const score = rawScore != null ? Math.min(100, Math.max(0, Number(rawScore))) : undefined;
  const overall = data.overall ?? 'No overall assessment provided.';
  const strengths = data.strengths ?? [];
  const weaknesses = data.weaknesses ?? [];
  const improvements = data.improvements ?? [];
  const rewriteSuggestion = getRewriteSuggestion(data);
  const hasError = !!data.error;
  const priorityActions = buildPriorityActions(weaknesses, improvements);
  const suggestionBullets = getSuggestionText(data);
  const [expandedActionId, setExpandedActionId] = React.useState<string | null>(null);
  const [selectedActionIds, setSelectedActionIds] = React.useState<Set<string>>(new Set());
  const [appliedActionIds, setAppliedActionIds] = React.useState<Set<string>>(new Set());
  const [isApplying, setIsApplying] = React.useState(false);
  const [applyError, setApplyError] = React.useState<string | null>(null);
  const [applyMessage, setApplyMessage] = React.useState<string | null>(null);
  const jobsFallbackFetchedRef = React.useRef<string | null>(null);

  const cardBg = colors.card;
  const surfaceBg = colors.surface ?? colors.background;

  const suggestionEntries = React.useMemo(() => {
    const entries: { id: string; title: string; text: string }[] = [];
    if (rewriteSuggestion) {
      entries.push({
        id: 'rewrite',
        title: 'Suggested rewrite',
        text: rewriteSuggestion,
      });
    }
    suggestionBullets.slice(0, 6).forEach((bullet, index) => {
      entries.push({
        id: `add-${index}`,
        title: `Add this bullet ${index + 1}`,
        text: bullet,
      });
    });
    return entries;
  }, [rewriteSuggestion, suggestionBullets]);

  const mergedPriorityActions = React.useMemo(() => {
    const baseActions: MergedPriorityItem[] = priorityActions.map((item) => ({
      id: item.id,
      title: item.title,
      detail: item.description,
      iconType: item.iconType,
      colorClass: item.colorClass,
    }));

    const suggestionActions: MergedPriorityItem[] = suggestionEntries.map((entry, index) => ({
      id: `suggestion-${entry.id}`,
      title: entry.title,
      detail: entry.text,
      suggestionText: entry.text,
      iconType: index % 2 === 0 ? 'bulb' : 'create',
      colorClass: 'blue',
    }));

    return [...baseActions, ...suggestionActions];
  }, [priorityActions, suggestionEntries]);

  const toggleActionSelected = (actionId: string) => {
    setSelectedActionIds((prev) => {
      const next = new Set(prev);
      if (next.has(actionId)) {
        next.delete(actionId);
      } else {
        next.add(actionId);
      }
      return next;
    });
  };

  const applySelectedChanges = () => {
    const run = async () => {
      try {
        setApplyError(null);
        setApplyMessage(null);
        const selectedItems = mergedPriorityActions.filter((item) =>
          selectedActionIds.has(item.id),
        );

        if (selectedItems.length === 0) {
          setApplyError('Select at least one action first.');
          return;
        }

        if (!uri) {
          setApplyError('Resume file missing. Re-upload your resume to generate an updated PDF.');
          return;
        }

        setIsApplying(true);
        if (Platform.OS === 'web') {
          const formData = new FormData();
          const sourceFile = getSourceUploadFile();
          if (sourceFile) {
            formData.append('file', sourceFile, sourceFile.name || name || 'resume.pdf');
          } else {
            if (!uri.startsWith('blob:') && !uri.startsWith('data:') && !uri.startsWith('http')) {
              setApplyError('Unsupported file source. Please re-upload and try again.');
              return;
            }
            const fileBlob = await fetch(uri).then((res) => res.blob());
            formData.append('file', fileBlob, name ?? 'resume.pdf');
          }
          formData.append('changes', JSON.stringify(selectedItems.map((item) => item.detail)));

          const response = await fetch(APPLY_FIXES_ENDPOINT, {
            method: 'POST',
            body: formData,
          });
          if (!response.ok) {
            const payload = await response.json().catch(() => ({}));
            const message =
              (payload && typeof payload.error === 'string' && payload.error) ||
              `Failed to generate updated PDF (${response.status})`;
            setApplyError(message);
            return;
          }

          const pdfBlob = await response.blob();
          const downloadUrl = URL.createObjectURL(pdfBlob);
          const downloadName = (name ?? 'resume').replace(/\.pdf$/i, '') + '-updated.pdf';
          const link = document.createElement('a');
          link.href = downloadUrl;
          link.download = downloadName;
          link.target = '_blank';
          link.rel = 'noopener';
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
          setApplyMessage('Updated PDF generated and download started.');
        } else {
          if (Constants.appOwnership === 'expo') {
            setApplyError(
              'Apply changes on Android/iOS requires a development build (not Expo Go).',
            );
            return;
          }

          let blobUtilModule: any;
          try {
            blobUtilModule = await import('react-native-blob-util');
          } catch {
            setApplyError(
              'Native PDF apply is unavailable right now. Use web, or run a dev build.',
            );
            return;
          }

          const blobUtil = blobUtilModule?.default ?? blobUtilModule;
          const configFn = blobUtil?.config ?? blobUtilModule?.config;
          const wrapFn = blobUtil?.wrap ?? blobUtilModule?.wrap;
          const iosApi = blobUtil?.ios ?? blobUtilModule?.ios;
          const androidApi = blobUtil?.android ?? blobUtilModule?.android;
          if (typeof configFn !== 'function' || typeof wrapFn !== 'function') {
            setApplyError(
              'Native PDF apply is unavailable in this runtime. Use web or a dev build.',
            );
            return;
          }

          const uploadPath = uri.startsWith('file://')
            ? uri.replace('file://', '')
            : uri;
          const fetchResult = await configFn({
            fileCache: true,
            appendExt: 'pdf',
          }).fetch(
            'POST',
            APPLY_FIXES_ENDPOINT,
            { 'Content-Type': 'multipart/form-data' },
            [
              {
                name: 'file',
                filename: name ?? 'resume.pdf',
                type: type ?? 'application/pdf',
                data: wrapFn(uploadPath),
              },
              {
                name: 'changes',
                data: JSON.stringify(selectedItems.map((item) => item.detail)),
              },
            ],
          );
          if (fetchResult.info().status >= 400) {
            setApplyError(`Failed to generate updated PDF (${fetchResult.info().status}).`);
            return;
          }

          const generatedPath = fetchResult.path();
          if (Platform.OS === 'ios' && iosApi?.previewDocument) {
            iosApi.previewDocument(generatedPath);
          } else if (androidApi?.actionViewIntent) {
            androidApi.actionViewIntent(generatedPath, 'application/pdf');
          } else {
            setApplyError('PDF was generated but cannot be opened on this device runtime.');
            return;
          }
          setApplyMessage('Updated PDF generated.');
        }

        setAppliedActionIds((prev) => {
          const next = new Set(prev);
          selectedItems.forEach((item) => next.add(item.id));
          return next;
        });
        setSelectedActionIds(new Set());
      } finally {
        setIsApplying(false);
      }
    };

    void run().catch((error) => {
      console.error('Apply all changes failed:', error);
      setApplyError('Unable to generate updated PDF right now.');
    });
  };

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
      AsyncStorage.setItem(LAST_FEEDBACK_STORAGE_KEY, feedback);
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
        // Non-blocking fallback; keep the feedback page usable.
      }
    };

    fetchJobsFallback();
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

        {mergedPriorityActions.length > 0 && (
          <View className="mb-5">
            <ThemedText type="subtitle" className="mb-3">
              Priority actions
            </ThemedText>
            {mergedPriorityActions.map((item) => {
              const isSelected = selectedActionIds.has(item.id);
              const isApplied = appliedActionIds.has(item.id);
              return (
                <ActionCard
                  key={item.id}
                  item={item}
                  expanded={expandedActionId === item.id}
                  checked={isSelected}
                  applied={isApplied}
                  cardBg={cardBg}
                  textColor={colors.text}
                  chevronColor={colors.icon}
                  onToggle={() =>
                    setExpandedActionId((current) =>
                      current === item.id ? null : item.id,
                    )
                  }
                  onToggleChecked={() => toggleActionSelected(item.id)}
                />
              );
            })}
            <TouchableOpacity
              className="py-3.5 px-5 rounded-xl items-center mt-2"
              style={{
                backgroundColor:
                  isApplying || selectedActionIds.size === 0 ? '#93C5FD' : '#1D4ED8',
              }}
              onPress={applySelectedChanges}
              disabled={isApplying || selectedActionIds.size === 0}
              activeOpacity={0.85}
            >
              <Text className="text-white font-semibold">
                {isApplying ? 'GENERATING PDF…' : 'APPLY ALL CHANGES'}
              </Text>
            </TouchableOpacity>
            {applyError ? (
              <Text className="text-xs mt-2" style={{ color: '#B91C1C' }}>
                {applyError}
              </Text>
            ) : null}
            {applyMessage ? (
              <Text className="text-xs mt-2" style={{ color: '#166534' }}>
                {applyMessage}
              </Text>
            ) : null}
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
