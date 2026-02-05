import { ANALYZE_ENDPOINT } from '@/constants/api';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function LoadingScreen() {
  const { uri, name, type } = useLocalSearchParams<{
    uri: string;
    name?: string;
    type?: string;
  }>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
      <View style={styles.container}>
        <Text style={styles.errorTitle}>Analysis failed</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <View style={styles.actions}>
          <Button title="Retry" onPress={analyze} />
          <View style={styles.spacer} />
          <Button
            title="Go back"
            onPress={() => router.back()}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
      <Text style={styles.text}>Analyzing your resume…</Text>
      <Text style={styles.subtext}>This may take a few moments.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  text: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
  },
  subtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  spacer: {
    width: 12,
  },
});