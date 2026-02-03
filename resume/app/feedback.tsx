import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function FeedbackScreen() {
  const { feedback } = useLocalSearchParams();

  let data: any = {};

  try {
    data = feedback ? JSON.parse(feedback as string) : {};
  } catch {
    data = { summary: "Invalid response format" };
  }

  return (
    <ScrollView style={styles.container}>

      <Text style={styles.title}>Resume Feedback</Text>

      <Text style={styles.sectionTitle}>Summary</Text>
      <Text>{data.overall ?? "No summary provided"}</Text>

      <Text style={styles.sectionTitle}>Strengths</Text>
      {(data.strengths ?? []).map((s: string, i: number) => (
        <Text key={i}>• {s}</Text>
      ))}

      <Text style={styles.sectionTitle}>Weaknesses</Text>
      {(data.weaknesses ?? []).map((w: string, i: number) => (
        <Text key={i}>• {w}</Text>
      ))}

      <Text style={styles.sectionTitle}>Improvements</Text>
      {(data.improvements ?? []).map((imp: string, i: number) => (
        <Text key={i}>• {imp}</Text>
      ))}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: "bold",
    marginTop: 20,
  },
});