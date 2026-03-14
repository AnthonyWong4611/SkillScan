import {
  ANALYZE_ENDPOINT,
  FALLBACK_ANALYZE_API_BASE,
  JOB_RECOMMENDATIONS_ENDPOINT,
} from '@/constants/api';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Button,
  Easing,
  Platform,
  Text,
  View,
} from 'react-native';
import { auth } from '@/constants/firebase';
import { computeBinaryFileHash } from '@/utils/fileHash';
import { fetchResumeByFileHash, saveResume } from '@/utils/resumeUtils';
import type { JobRecommendation } from '@/types/jobs';
import {
  clearPendingUploadFile,
  getPendingUploadFile,
} from '@/utils/pendingUpload';

const STEPS = ['Uploading resume…', 'Analyzing keywords & ATS…', 'Almost there…'];
const FALLBACK_ANALYZE_ENDPOINT = `${FALLBACK_ANALYZE_API_BASE}/analyze`;
const FALLBACK_JOB_RECOMMENDATIONS_ENDPOINT = `${FALLBACK_ANALYZE_API_BASE}/jobs/recommendations`;

async function fetchWithFallback(
  primaryUrl: string,
  fallbackUrl: string,
  init: RequestInit,
): Promise<Response> {
  try {
    const primaryResponse = await fetch(primaryUrl, init);
    if (primaryResponse.ok || primaryResponse.status < 500) {
      return primaryResponse;
    }
  } catch {
    // Network/path failures should try fallback.
  }
  return fetch(fallbackUrl, init);
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function buildAnalysisErrorMessage(status: number, data: any): string {
  const serverMessage =
    data && typeof data.error === 'string' ? data.error : `Request failed (${status})`;

  if (status === 429) {
    const retryAfterSeconds =
      data && typeof data.retryAfterSeconds === 'number'
        ? data.retryAfterSeconds
        : null;
    if (retryAfterSeconds != null) {
      return `Analysis is temporarily rate-limited. Please try again in about ${retryAfterSeconds} seconds.`;
    }
    return 'Analysis is temporarily rate-limited. Please wait a bit and try again.';
  }

  return serverMessage;
}

function buildJobQuery(data: any): string {
  const strengths = Array.isArray(data?.strengths) ? data.strengths : [];
  const improvements = Array.isArray(data?.improvements) ? data.improvements : [];
  const base = [data?.overall, strengths[0], improvements[0]]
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

export default function LoadingScreen() {
  const { uri, name, type } = useLocalSearchParams<{
    uri: string;
    name?: string;
    type?: string;
  }>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const autoStartedRef = useRef(false);
  const progressAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => {
      setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
    }, 2500);
    return () => clearInterval(t);
  }, [loading]);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: false,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(progressAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progressAnim]);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const analyze = useCallback(async () => {
    if (!uri) {
      setError('No file to analyze.');
      setLoading(false);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const pendingFile = Platform.OS === 'web' ? getPendingUploadFile() : null;
      const user = auth.currentUser;
      let fileHash: string | null = null;

      try {
        fileHash = await withTimeout(
          computeBinaryFileHash({
            uri,
            file: pendingFile,
          }),
          15000,
          'Resume hashing',
        );
      } catch (hashError) {
        console.error('Resume hashing failed:', hashError);
      }

      if (user && fileHash) {
        try {
          const cachedResume = await withTimeout(
            fetchResumeByFileHash(user.uid, fileHash),
            8000,
            'Resume cache lookup',
          );

          if (cachedResume?.id && cachedResume.feedback) {
            router.replace({
              pathname: '/feedback',
              params: {
                resumeId: cachedResume.id,
                feedback: cachedResume.feedback,
                jobs: JSON.stringify(cachedResume.jobRecommendations ?? []),
                ...(uri ? { uri } : {}),
                ...(name ? { name } : {}),
                ...(type ? { type } : {}),
              },
            });
            return;
          }
        } catch (cacheError) {
          console.error('Resume cache lookup failed:', cacheError);
        }
      }

      const formData = new FormData();
      if (Platform.OS === 'web') {
        if (pendingFile) {
          formData.append(
            'file',
            pendingFile,
            pendingFile.name || name || 'resume.pdf',
          );
        } else if (uri?.startsWith('blob:')) {
          const blob = await fetch(uri).then((res) => res.blob());
          formData.append('file', blob, name ?? 'resume.pdf');
        } else {
          throw new Error('No file available for upload.');
        }
      } else {
        formData.append('file', {
          uri,
          name: name ?? 'resume.pdf',
          type: type ?? 'application/pdf',
        } as any);
      }

      const response = await withTimeout(
        fetchWithFallback(
          ANALYZE_ENDPOINT,
          FALLBACK_ANALYZE_ENDPOINT,
          {
            method: 'POST',
            body: formData,
          },
        ),
        90000,
        'Resume analysis request',
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg = buildAnalysisErrorMessage(response.status, data);
        setError(msg);
        setLoading(false);
        return;
      }

      let jobRecommendations: JobRecommendation[] = [];
      try {
        const jobsResponse = await withTimeout(
          fetchWithFallback(
            JOB_RECOMMENDATIONS_ENDPOINT,
            FALLBACK_JOB_RECOMMENDATIONS_ENDPOINT,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                query: buildJobQuery(data),
                targetRoles: toStringArray(data?.target_roles),
                roleKeywords: toStringArray(data?.role_keywords),
                resultsPerPage: 8,
              }),
            },
          ),
          40000,
          'Job recommendations request',
        );

        if (jobsResponse.ok) {
          const jobsData = await jobsResponse.json().catch(() => ({}));
          if (Array.isArray(jobsData?.recommendations)) {
            jobRecommendations = jobsData.recommendations;
          }
        }
      } catch (jobsError) {
        console.error('Job recommendation fetch failed:', jobsError);
      }

      let savedResumeId: string | null = null;
      try {
        if (user) {
          savedResumeId = await withTimeout(
            saveResume(user.uid, {
              fileName: name ?? 'resume.pdf',
              storagePath: '',
              fileType: type ?? 'application/pdf',
              fileHash: fileHash ?? undefined,
              feedback: JSON.stringify(data),
              score: data.literacy_score ?? data.score ?? null,
              jobRecommendations,
              jobRecommendationsFetchedAt: new Date().toISOString(),
              version: 1,
            }),
            12000,
            'Saving resume',
          );
        }
      } catch (e) {
        console.error("Save failed:", e);
      }

      router.replace({
        pathname: '/feedback',
        params: {
          feedback: JSON.stringify(data),
          jobs: JSON.stringify(jobRecommendations),
          ...(uri ? { uri } : {}),
          ...(name ? { name } : {}),
          ...(type ? { type } : {}),
          ...(savedResumeId ? { resumeId: savedResumeId } : {}),
        },
      });
    } catch (e) {
      console.error(e);
      const message =
        e instanceof Error ? e.message : 'Network or server error.';
      setError(message);
      setLoading(false);
    } finally {
      if (Platform.OS === 'web') {
        clearPendingUploadFile();
      }
    }
  }, [uri, name, type]);

  React.useEffect(() => {
    if (autoStartedRef.current) return;
    autoStartedRef.current = true;
    analyze();
  }, [analyze]);

  if (error) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center p-6">
        <Text className="text-xl font-semibold mb-3 text-center">
          Analysis failed
        </Text>
        <Text className="text-sm text-gray-600 text-center mb-6">{error}</Text>
        <View className="flex-row gap-3">
          <Button title="Retry" onPress={analyze} />
          <Button title="Go back" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '90%'],
  });

  return (
    <View className="flex-1 bg-slate-50 items-center justify-center p-6">
      <View className="mb-6">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
      <Text className="text-xl font-bold text-slate-900">Scanning resume</Text>
      <Animated.Text
        className="mt-2 text-[15px] font-medium text-tint"
        style={{ opacity: pulseAnim }}
      >
        {STEPS[stepIndex]}
      </Animated.Text>
      <View className="mt-7 w-[80%] max-w-[280px] h-1.5 rounded-full bg-slate-200 overflow-hidden">
        <Animated.View
          className="h-full rounded-full bg-tint"
          style={{ width: progressWidth }}
        />
      </View>
      <Text className="mt-3 text-[13px] text-slate-400">
        This usually takes 10–30 seconds
      </Text>
    </View>
  );
}
