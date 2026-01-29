import React from "react";
import { View, Text, ScrollView } from "react-native";
import feedback from "../../assets/mockFeedback.json";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/constants/firebase";
import { Redirect } from "expo-router";

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  if (!loading && !user) {
    return <Redirect href="../login" />;
  }

  return (
    <ScrollView style={{ padding: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: "700", marginBottom: 12 }}>
        Resume Feedback
      </Text>

      <Text style={{ fontWeight: "700", marginTop: 8 }}>
        Overall Assessment
      </Text>
      <Text style={{ marginBottom: 12 }}>
        {feedback.overall_assessment}
      </Text>

      <Text style={{ fontWeight: "700" }}>Strengths</Text>
      {feedback.strengths.map((item, idx) => (
        <Text key={idx}>• {item}</Text>
      ))}

      <Text style={{ fontWeight: "700", marginTop: 12 }}>
        Weaknesses
      </Text>
      {feedback.weaknesses.map((item, idx) => (
        <Text key={idx}>• {item}</Text>
      ))}

      <Text style={{ fontWeight: "700", marginTop: 12 }}>
        Suggestions
      </Text>
      {feedback.suggestions.map((item, idx) => (
        <Text key={idx}>• {item}</Text>
      ))}

      <Text style={{ fontWeight: "700", marginTop: 12 }}>
        Rewritten Bullet
      </Text>
      <Text style={{ fontStyle: "italic" }}>
        Original: {feedback.rewritten_bullet.original}
      </Text>
      <Text>
        Improved: {feedback.rewritten_bullet.improved}
      </Text>
    </ScrollView>
  );
}
