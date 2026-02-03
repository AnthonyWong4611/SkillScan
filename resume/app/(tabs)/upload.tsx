import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import {
    PickedImage,
    pickFromLibrary,
    takePhoto,
} from "@/hooks/use-file-picker";
import { useState, useEffect } from "react";
import {
    ActivityIndicator,
    Alert,
    Button,
    Image,
    ScrollView,
    StyleSheet,
} from "react-native";

import { auth } from "@/constants/firebase";
import { db } from "@/constants/firebase";
import { doc, getDoc } from "firebase/firestore";
import { router } from "expo-router";

// Upload Screen Component
export default function UploadScreen() {
  const [selectedImage, setSelectedImage] = useState<PickedImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState("");

  useEffect(() => {
    const loadUser = async () => {
      const user = auth.currentUser;
      if (!user) return;
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        setUsername(snap.data().username);
      }
    };
    loadUser();
  }, []);

  const handlePickFromLibrary = async () => {
    try {
      setLoading(true);
      const image = await pickFromLibrary();
      if (image) {
        setSelectedImage(image);
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to pick image",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      setLoading(true);
      const image = await takePhoto();
      if (image) {
        setSelectedImage(image);
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to take photo",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setSelectedImage(null);
  };

  const handleAnalyze = () => {
    if (!selectedImage) return;
  
    router.push({
      pathname: "/LoadingScreen",
      params: {
        uri: selectedImage.uri,
        name: selectedImage.name,
        type: selectedImage.mimeType,
      },
    });
  };
  
  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="subtitle" style={{ marginTop: 20 }}>Hello {username}</ThemedText>
        <ThemedText type="title" style={{ marginTop: 5 }}>Upload Resume</ThemedText>

        <ThemedView style={styles.buttonContainer}>
          <Button
            title="Pick from Library"
            onPress={handlePickFromLibrary}
            disabled={loading}
          />
        </ThemedView>

        <ThemedView style={styles.buttonContainer}>
          <Button
            title="Take Photo"
            onPress={handleTakePhoto}
            disabled={loading}
          />
        </ThemedView>

        {loading && (
          <ThemedView style={styles.loadingContainer}>
            <ActivityIndicator size="large" />
            <ThemedText>Processing...</ThemedText>
          </ThemedView>
        )}

        {selectedImage && !loading && (
          <ThemedView style={styles.imageContainer}>
            <ThemedText type="subtitle">Selected File</ThemedText>
            <Image source={{ uri: selectedImage.uri }} style={styles.image} />
            <ThemedView style={styles.infoContainer}>
              <ThemedText>Name: {selectedImage.name}</ThemedText>
              <ThemedText>Type: {selectedImage.mimeType}</ThemedText>
              {selectedImage.size && (
                <ThemedText>
                  Size: {(selectedImage.size / 1024).toFixed(2)} KB
                </ThemedText>
              )}
            </ThemedView>

            <Button title="Analyze Resume" onPress={handleAnalyze} />

            <ThemedView style={styles.buttonContainer}>
              <Button title="Clear Selection" onPress={handleClear} />
            </ThemedView>
          </ThemedView>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  buttonContainer: {
    marginVertical: 10,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
  },
  imageContainer: {
    marginTop: 20,
    borderRadius: 8,
    padding: 15,
  },
  image: {
    width: "100%",
    height: 300,
    borderRadius: 8,
    marginVertical: 15,
  },
  infoContainer: {
    marginVertical: 10,
  },
});
