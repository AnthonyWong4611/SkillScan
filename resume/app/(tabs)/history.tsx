import { auth } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { useTheme } from '@/contexts/ThemeProvider';
import type { Resume } from '@/types/resume';
import { getLatestEditableResumeSession } from '@/utils/latestEditableResume';
import { fetchResumes } from '@/utils/resumeUtils';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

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
  if (!time) return 'Recently analyzed';
  return new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getScoreTone(score: number | undefined, colors: ReturnType<typeof useTheme>['colors']) {
  if (score == null) {
    return {
      background: colors.slate[100],
      color: colors.slate[600],
      label: 'Pending',
    };
  }

  if (score >= 80) {
    return {
      background: colors.green[100],
      color: colors.green[600],
      label: 'Strong',
    };
  }

  if (score >= 60) {
    return {
      background: colors.amber[100],
      color: colors.amber[600],
      label: 'Needs work',
    };
  }

  return {
    background: colors.red[100],
    color: colors.red[600],
    label: 'Low score',
  };
}

export default function HistoryScreen() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { colors } = useTheme();
  const slate = colors.slate ?? {};
  const latestEditableSession = getLatestEditableResumeSession();

  const loadResumes = useCallback(async () => {
    const currentUser = auth.currentUser;
    setLoading(true);

    if (!currentUser) {
      setResumes([]);
      setLoading(false);
      return;
    }

    try {
      const items = await fetchResumes(currentUser.uid);
      setResumes(items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  useFocusEffect(
    useCallback(() => {
      void loadResumes();
    }, [loadResumes])
  );

  const stats = useMemo(() => {
    const scored = resumes.filter((resume) => typeof resume.score === 'number');
    const averageScore = scored.length
      ? Math.round(
          scored.reduce((sum, resume) => sum + Number(resume.score ?? 0), 0) /
            scored.length
        )
      : null;

    return {
      total: resumes.length,
      averageScore,
      latest: resumes[0]?.uploadedAt ?? null,
    };
  }, [resumes]);

  if (loading) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.background }}
      >
        <Text style={{ color: slate[500] }}>Loading history…</Text>
      </View>
    );
  }

  if (!resumes.length) {
    return (
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ backgroundColor: colors.background }}
      >
        <View
          className="w-20 h-20 rounded-full items-center justify-center mb-5"
          style={{ backgroundColor: colors.indigo[50] }}
        >
          <Ionicons name="document-text-outline" size={34} color={colors.indigo[600]} />
        </View>
        <Text
          className="text-xl font-bold"
          style={{ color: colors.text }}
        >
          No resumes uploaded yet
        </Text>
        <Text
          className="text-sm text-center mt-2"
          style={{ color: slate[500] }}
        >
          Once you analyze a resume, it will show up here with its score and feedback.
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
          My Resumes
        </Text>
        <Text
          className="text-sm mt-2 leading-5"
          style={{ color: slate[500] }}
        >
          Review past analyses, compare scores, and reopen feedback.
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
            Total Resumes
          </Text>
          <Text
            className="text-2xl font-bold mt-2"
            style={{ color: colors.text }}
          >
            {stats.total}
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
            Avg. Score
          </Text>
          <Text
            className="text-2xl font-bold mt-2"
            style={{ color: colors.text }}
          >
            {stats.averageScore != null ? stats.averageScore : '—'}
          </Text>
        </View>
      </View>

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
              MOST RECENT
            </Text>
            <Text
              className="text-lg font-bold mt-2"
              style={{ color: colors.text }}
              numberOfLines={1}
            >
              {resumes[0]?.fileName}
            </Text>
            <Text className="text-sm mt-1" style={{ color: slate[500] }}>
              {formatUploadedAt(stats.latest)}
            </Text>
          </View>
          <View
            className={`${uiPatterns.badge} min-w-[84px]`}
            style={{ backgroundColor: colors.card }}
          >
            <Text className="text-xs font-semibold" style={{ color: slate[500] }}>
              Score
            </Text>
            <Text
              className="text-xl font-bold mt-1"
              style={{ color: colors.text }}
            >
              {resumes[0]?.score ?? '—'}
            </Text>
          </View>
        </View>
      </View>

      <View className="mb-2">
        <Text
          className={uiPatterns.sectionEyebrow}
          style={{ color: slate[400] }}
        >
          SAVED ANALYSES
        </Text>
      </View>

      {resumes.map((resume, index) => {
        const scoreTone = getScoreTone(resume.score, colors);
        const canEditNow = Boolean(
          index === 0 &&
            resume.id &&
            latestEditableSession?.resumeId &&
            latestEditableSession.resumeId === resume.id &&
            latestEditableSession.uri
        );

        return (
          <TouchableOpacity
            key={resume.id}
            className={uiPatterns.listCard}
            style={[
              { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
              platformStyles.shadowCardSubtle,
            ]}
            onPress={() =>
              router.push({
                pathname: '/feedback',
                params: { resumeId: resume.id },
              })
            }
            activeOpacity={0.88}
          >
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text
                  className="text-[15px] font-semibold"
                  style={{ color: colors.text }}
                  numberOfLines={1}
                >
                  {resume.fileName}
                </Text>
                <Text className="text-sm mt-1" style={{ color: slate[500] }}>
                  {formatUploadedAt(resume.uploadedAt)}
                </Text>
              </View>

              <View
                className={`${uiPatterns.badge} min-w-[88px]`}
                style={{ backgroundColor: scoreTone.background }}
              >
                <Text
                  className="text-[11px] font-semibold"
                  style={{ color: scoreTone.color }}
                >
                  {scoreTone.label}
                </Text>
                <Text
                  className="text-lg font-bold mt-0.5"
                  style={{ color: scoreTone.color }}
                >
                  {resume.score ?? '—'}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between mt-3 pt-3 border-t" style={{ borderColor: slate[100] }}>
              <View className="flex-row items-center">
                <View
                  className={`${uiPatterns.iconTile} mr-3`}
                  style={{ backgroundColor: slate[100] }}
                >
                  <Ionicons name="sparkles-outline" size={18} color={slate[600]} />
                </View>
                <Text className="text-sm font-medium" style={{ color: colors.text }}>
                  Open Feedback
                </Text>
              </View>

              {canEditNow ? (
                <TouchableOpacity
                  className="px-3 py-2 rounded-xl"
                  style={{ backgroundColor: colors.indigo[50] }}
                  onPress={(event) => {
                    event.stopPropagation();
                    router.push('/resume-editor');
                  }}
                  activeOpacity={0.85}
                >
                  <Text className="text-sm font-semibold" style={{ color: colors.indigo[600] }}>
                    Edit now
                  </Text>
                </TouchableOpacity>
              ) : (
                <Ionicons name="chevron-forward" size={20} color={slate[400]} />
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
