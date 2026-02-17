import { ANALYZE_ENDPOINT } from '@/constants/api';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Button,
  Easing,
  Text,
  View,
} from 'react-native';
import { auth } from '@/constants/firebase';
import { saveResume } from '@/utils/resumeUtils';

const STEPS = ['Uploading resume…', 'Analyzing keywords & ATS…', 'Almost there…'];

export default function LoadingScreen() {
  const { uri, name, type } = useLocalSearchParams<{
    uri: string;
    name?: string;
    type?: string;
  }>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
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
      const formData = new FormData();
      formData.append('file', {
        uri,
        name: name ?? 'resume.pdf',
        type: type ?? 'application/pdf',
      } as any);

      const response = await fetch(ANALYZE_ENDPOINT, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg =
          (data && typeof data.error === 'string' && data.error) ||
          `Request failed (${response.status})`;
        setError(msg);
        setLoading(false);
        return;
      }

      try {
        const user = auth.currentUser;
        if (user) {
          await saveResume(user.uid, {
            fileName: name ?? 'resume.pdf',
            storagePath: '',
            fileType: type ?? 'application/pdf',
            feedback: JSON.stringify(data),
            score: data.score ?? null,
            version: 1,
          });
        }
      } catch (e) {
        console.error("Save failed:", e);
      }

      router.replace({
        pathname: '/feedback',
        params: { feedback: JSON.stringify(data) },
      });
    } catch (e) {
      console.error(e);
      const message =
        e instanceof Error ? e.message : 'Network or server error.';
      setError(message);
      setLoading(false);
    }
  }, [uri, name, type]);

  React.useEffect(() => {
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