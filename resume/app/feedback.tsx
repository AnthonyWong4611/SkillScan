import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type FeedbackData = {
  overall?: string;
  strengths?: string[];
  weaknesses?: string[];
  improvements?: string[];
  rewrite_example?: string;
  error?: string;
};

export default function FeedbackScreen() {
  const { feedback } = useLocalSearchParams<{ feedback?: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  let data: FeedbackData = {};
  try {
    data = feedback ? JSON.parse(feedback) : {};
  } catch {
    data = { overall: 'Invalid response format.' };
  }

  const overall = data.overall ?? 'No overall assessment provided.';
  const strengths = data.strengths ?? [];
  const weaknesses = data.weaknesses ?? [];
  const improvements = data.improvements ?? [];
  const rewriteExample = data.rewrite_example;
  const hasError = !!data.error;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <ThemedText type="title" style={styles.title}>
        Resume Feedback
      </ThemedText>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Overall assessment
        </ThemedText>
        <ThemedText style={styles.body}>{overall}</ThemedText>
      </ThemedView>

      {strengths.length > 0 && (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Strengths
          </ThemedText>
          {strengths.map((s: string, i: number) => (
            <View key={i} style={styles.bulletRow}>
              <ThemedText style={styles.bullet}>•</ThemedText>
              <ThemedText style={styles.bulletText}>{s}</ThemedText>
            </View>
          ))}
        </ThemedView>
      )}

      {weaknesses.length > 0 && (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Weaknesses
          </ThemedText>
          {weaknesses.map((w: string, i: number) => (
            <View key={i} style={styles.bulletRow}>
              <ThemedText style={styles.bullet}>•</ThemedText>
              <ThemedText style={styles.bulletText}>{w}</ThemedText>
            </View>
          ))}
        </ThemedView>
      )}

      {improvements.length > 0 && (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Suggestions
          </ThemedText>
          {improvements.map((imp: string, i: number) => (
            <View key={i} style={styles.bulletRow}>
              <ThemedText style={styles.bullet}>•</ThemedText>
              <ThemedText style={styles.bulletText}>{imp}</ThemedText>
            </View>
          ))}
        </ThemedView>
      )}

      {rewriteExample && (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Rewritten bullet example
          </ThemedText>
          <ThemedText style={styles.body}>{rewriteExample}</ThemedText>
        </ThemedView>
      )}

      {hasError && (
        <ThemedView style={styles.section}>
          <ThemedText style={[styles.body, styles.errorText]}>
            {data.error}
          </ThemedText>
        </ThemedView>
      )}

      <View style={styles.navRow}>
        <TouchableOpacity
          style={[styles.navButton, { backgroundColor: colors.tint }]}
          onPress={() => router.push('/(tabs)/upload')}
        >
          <Text style={styles.navButtonText}>Upload another</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.navButton, styles.navButtonSecondary]}
          onPress={() => router.push('/(tabs)')}
        >
          <ThemedText type="defaultSemiBold">Home</ThemedText>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 4,
  },
  bullet: {
    marginRight: 8,
    fontSize: 16,
    lineHeight: 24,
  },
  bulletText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
  },
  errorText: {
    opacity: 0.9,
  },
  navRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  navButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 120,
  },
  navButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#687076',
  },
  navButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
