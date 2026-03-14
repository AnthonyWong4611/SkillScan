import { ResumeStrengthCard } from '@/components/resume-strength-card';
import { ThemedText } from '@/components/themed-text';
import {
  APPLY_FIXES_ENDPOINT,
  JOB_RECOMMENDATIONS_ENDPOINT,
  LAST_FEEDBACK_STORAGE_KEY,
} from '@/constants/api';
import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { FeedbackData, PriorityAction } from '@/types/feedback';
import type { JobRecommendation } from '@/types/jobs';
import {
  getLatestEditableResumeSession,
  setLatestEditableResumeSession,
} from '@/utils/latestEditableResume';
import { buildPriorityActions } from '@/utils/feedback';
import { getSourceUploadFile } from '@/utils/pendingUpload';
import {
  buildEditableSuggestions,
  buildSuggestionsEmailBody,
} from '@/utils/resumeEditor';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  suggestionText?: string;
};

function ActionCard({
  item,
  expanded,
  checked,
  applied,
  cardBg,
  borderColor,
  surfaceBg,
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
  borderColor: string;
  surfaceBg: string;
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
      className={uiPatterns.expandableCard}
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
          className={`${uiPatterns.iconTile} mr-3`}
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
            className={`flex-row items-center mt-3 ${uiPatterns.nestedSurface}`}
            style={{
              backgroundColor: checked || applied ? '#16A34A' : surfaceBg,
              borderWidth: 1,
              borderColor: checked || applied ? '#16A34A' : borderColor,
            }}
            onPress={onToggleChecked}
            activeOpacity={0.85}
            disabled={applied}
          >
            <View
              className="w-5 h-5 rounded border items-center justify-center mr-2"
              style={{
                borderColor: checked || applied ? '#1D4ED8' : '#94A3B8',
                backgroundColor: checked || applied ? '#1D4ED8' : cardBg,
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

  const rawScore = data.score ?? data.literacy_score;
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

  const sendSuggestionsEmail = React.useCallback(() => {
    const recipient = auth.currentUser?.email ?? '';
    const subject = encodeURIComponent(`SkillScan suggestions for ${name ?? 'your resume'}`);
    const body = encodeURIComponent(buildSuggestionsEmailBody(data, editableSuggestions));
    void openExternalUrl(`mailto:${encodeURIComponent(recipient)}?subject=${subject}&body=${body}`);
  }, [data, editableSuggestions, name]);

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
          if (!uri.startsWith('file://') && !uri.startsWith('content://') && !uri.startsWith('http')) {
            setApplyError('Unsupported file source. Please re-upload and try again.');
            return;
          }

          const formData = new FormData();
          formData.append('file', {
            uri,
            name: name ?? 'resume.pdf',
            type: type ?? 'application/pdf',
          } as any);
          formData.append('changes', JSON.stringify(selectedItems.map((item) => item.detail)));
          formData.append('delivery', 'url');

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

          const payload = await response.json().catch(() => ({}));
          const downloadUrl =
            payload && typeof payload.downloadUrl === 'string' ? payload.downloadUrl : '';
          if (!downloadUrl) {
            setApplyError('Updated PDF was generated but no download link was returned.');
            return;
          }

          await openExternalUrl(downloadUrl);
          setApplyMessage('Updated PDF generated and opened.');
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
                  borderColor={borderColor}
                  surfaceBg={surfaceBg}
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
              className={`${uiPatterns.ctaButtonInline} mt-2`}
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

        <View className="flex-row gap-3 mt-6">
          <TouchableOpacity
            className={`${uiPatterns.ctaButtonInline} min-w-[120px]`}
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
            className={`${uiPatterns.ctaButtonInline} min-w-[120px] bg-transparent border border-slate-500`}
            onPress={() => router.push('/(tabs)')}
          >
            <ThemedText type="defaultSemiBold">Home</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
