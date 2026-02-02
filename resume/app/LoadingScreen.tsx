import React, { useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";

export default function LoadingScreen() {
  const { uri, name, type } = useLocalSearchParams();

  useEffect(() => {
    const analyze = async () => {
      try {
        const formData = new FormData();

        formData.append("file", {
          uri,
          name: name || "resume.pdf",
          type: type || "application/pdf",
        } as any);

        const response = await fetch(
          "https://skillscan-backend.onrender.com/analyze",
          {
            method: "POST",
            body: formData,
          }
        );

        const data = await response.json();

        router.replace({
          pathname: "/feedback",
          params: {
            feedback: JSON.stringify(data),
          },
        });

      } catch (e) {
        console.error(e);
        Alert.alert("Failed to analyze resume");
        router.back();
      }
    };

    analyze();
  }, []);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
      <Text style={styles.text}>Processing your resume...</Text>
      <Text style={styles.subtext}>This may take a few moments</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: "600",
  },
  subtext: {
    marginTop: 8,
    fontSize: 14,
    color: "#666",
  },
});