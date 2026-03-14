import { auth } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { useTheme } from '@/contexts/ThemeProvider';
import type { JobRecommendation } from '@/types/jobs';
import type { Resume } from '@/types/resume';
import { fetchResumes } from '@/utils/resumeUtils';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type ResumeJobsGroup = {
  resumeId: string;
  fileName: string;
  uploadedAt: unknown;
  jobs: JobRecommendation[];
};

function getPrimaryRoleLabel(jobs: JobRecommendation[]) {
  const titles = jobs
    .map((job) => job.title?.trim())
    .filter((title): title is string => Boolean(title));

  if (!titles.length) return 'General matches';

  const frequency = new Map<string, number>();
  titles.forEach((title) => {
    frequency.set(title, (frequency.get(title) ?? 0) + 1);
  });

  return [...frequency.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

function getTimestampValue(value: unknown) {
  if (!value) return 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object' && value !== null) {
    if ('seconds' in value && typeof (value as { seconds?: unknown }).seconds === 'number') {
      return (value as { seconds: number }).seconds * 1000;
    }
    if ('toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
      return ((value as { toDate: () => Date }).toDate()).getTime();
    }
  }
  return 0;
}

function formatUploadedAt(value: unknown) {
  const time = getTimestampValue(value);
  if (!time) return 'Recently saved';
  return new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

async function openExternalUrl(target: string) {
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

export default function RecommendedJobsScreen() {
  const [groups, setGroups] = useState<ResumeJobsGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const { colors } = useTheme();
  const router = useRouter();
  const slate = colors.slate ?? {};

  const loadJobs = useCallback(async () => {
    const user = auth.currentUser;
    setLoading(true);

    if (!user) {
      setGroups([]);
      setLoading(false);
      return;
    }

    try {
      const resumes = await fetchResumes(user.uid);
      const grouped = resumes
        .filter((resume) => Array.isArray(resume.jobRecommendations) && resume.jobRecommendations.length > 0)
        .map((resume: Resume) => ({
          resumeId: resume.id ?? '',
          fileName: resume.fileName,
          uploadedAt: resume.uploadedAt,
          jobs: resume.jobRecommendations ?? [],
        }))
        .sort((a, b) => getTimestampValue(b.uploadedAt) - getTimestampValue(a.uploadedAt));

      setGroups(grouped);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  useFocusEffect(
    useCallback(() => {
      void loadJobs();
    }, [loadJobs])
  );

  const stats = useMemo(() => {
    return {
      resumesWithMatches: groups.length,
      latestGroup: groups[0] ?? null,
      recentFocus: groups[0] ? getPrimaryRoleLabel(groups[0].jobs) : null,
    };
  }, [groups]);

  if (loading) {
    return (
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: colors.background }}
      >
        <Text style={{ color: slate[500] }}>Loading job recommendations…</Text>
      </View>
    );
  }

  if (!groups.length) {
    return (
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ backgroundColor: colors.background }}
      >
        <View
          className="w-20 h-20 rounded-full items-center justify-center mb-5"
          style={{ backgroundColor: colors.indigo[50] }}
        >
          <Ionicons name="briefcase-outline" size={34} color={colors.indigo[600]} />
        </View>
        <Text
          className="text-xl font-bold"
          style={{ color: colors.text }}
        >
          No recommended jobs yet
        </Text>
        <Text
          className="text-sm text-center mt-2"
          style={{ color: slate[500] }}
        >
          Analyze a resume first to save role recommendations tied to that upload.
        </Text>
        <TouchableOpacity
          className={uiPatterns.ctaButton}
          style={[{ backgroundColor: colors.tint }, platformStyles.shadowCardTint]}
          onPress={() => router.push('/(tabs)/upload')}
          activeOpacity={0.85}
        >
          <Text className="font-semibold text-white">Scan Resume</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: 64,
        paddingBottom: 28,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-5">
        <Text
          className="text-3xl font-bold tracking-tight"
          style={{ color: colors.text }}
        >
          Recommended Jobs
        </Text>
        <Text
          className="text-sm mt-2 leading-5"
          style={{ color: slate[500] }}
        >
          Browse saved job matches from your past resume analyses and jump back into the related feedback.
        </Text>
      </View>

      <View className="flex-row gap-3 mb-5">
        <View
          className={uiPatterns.statCard}
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text className="text-xs font-semibold" style={{ color: slate[500] }}>
            Matched Resumes
          </Text>
          <Text
            className="text-2xl font-bold mt-2"
            style={{ color: colors.text }}
          >
            {stats.resumesWithMatches}
          </Text>
        </View>
        <View
          className={uiPatterns.statCard}
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text className="text-xs font-semibold" style={{ color: slate[500] }}>
            Recent Focus
          </Text>
          <Text
            className="text-base font-bold mt-2"
            style={{ color: colors.text }}
            numberOfLines={2}
          >
            {stats.recentFocus ?? '—'}
          </Text>
        </View>
      </View>

      {stats.latestGroup ? (
        <View
          className={`${uiPatterns.surfaceCardSpacious} mb-5`}
          style={[
            {
              backgroundColor: colors.indigo[50],
              borderColor: colors.indigo[100] ?? slate[100],
              borderWidth: 1,
            },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 pr-2">
              <Text
                className="text-xs font-semibold tracking-widest"
                style={{ color: colors.indigo[600] }}
              >
                MOST RECENT MATCHES
              </Text>
              <Text
                className="text-lg font-bold mt-2"
                style={{ color: colors.text }}
                numberOfLines={1}
              >
                {stats.latestGroup.fileName}
              </Text>
              <Text className="text-sm mt-1" style={{ color: slate[500] }}>
                {formatUploadedAt(stats.latestGroup.uploadedAt)}
              </Text>
            </View>
            <View
              className={`${uiPatterns.badge} max-w-[140px]`}
              style={{ backgroundColor: colors.card }}
            >
              <Text className="text-xs font-semibold text-center" style={{ color: slate[500] }}>
                Focus Role
              </Text>
              <Text
                className="text-sm font-bold mt-1 text-center"
                style={{ color: colors.text }}
                numberOfLines={2}
              >
                {getPrimaryRoleLabel(stats.latestGroup.jobs)}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      <View className="mb-2">
        <Text
          className={uiPatterns.sectionEyebrow}
          style={{ color: slate[400] }}
        >
          SAVED MATCHES
        </Text>
      </View>

      {groups.map((group) => (
        <View
          key={group.resumeId || `${group.fileName}-${group.jobs.length}`}
          className={uiPatterns.listCard}
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 pr-2">
              <Text
                className="text-[15px] font-semibold"
                style={{ color: colors.text }}
                numberOfLines={1}
              >
                {group.fileName}
              </Text>
              <Text className="text-sm mt-1" style={{ color: slate[500] }}>
                {formatUploadedAt(group.uploadedAt)} • Top Suggestions
              </Text>
            </View>

            <View
              className={`${uiPatterns.badge} max-w-[140px]`}
              style={{ backgroundColor: colors.indigo[50] }}
            >
              <Text
                className="text-[11px] font-semibold"
                style={{ color: colors.indigo[600], textAlign: 'center' }}
              >
                Focus Role
              </Text>
              <Text
                className="text-sm font-bold mt-0.5 text-center"
                style={{ color: colors.indigo[600] }}
                numberOfLines={2}
              >
                {getPrimaryRoleLabel(group.jobs)}
              </Text>
            </View>
          </View>

          <View className="mt-3 pt-3 border-t" style={{ borderColor: slate[100] }}>
            {group.jobs.slice(0, 4).map((job) => (
              <TouchableOpacity
                key={`${group.resumeId}-${job.id}`}
                className={`flex-row items-center ${uiPatterns.nestedSurface} mb-2`}
                style={{ backgroundColor: colors.background }}
                onPress={() => {
                  void openExternalUrl(job.applyUrl);
                }}
                activeOpacity={0.85}
              >
                <View
                  className={`${uiPatterns.iconTile} mr-3`}
                  style={{ backgroundColor: slate[100] }}
                >
                  <Ionicons name="briefcase-outline" size={18} color={slate[600]} />
                </View>

                <View className="flex-1">
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: colors.text }}
                    numberOfLines={1}
                  >
                    {job.title}
                  </Text>
                  <Text
                    className="text-xs mt-0.5"
                    style={{ color: slate[500] }}
                    numberOfLines={1}
                  >
                    {job.company}
                    {job.location ? ` • ${job.location}` : ''}
                  </Text>
                </View>

                <Ionicons name="open-outline" size={18} color={slate[400]} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
