import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import {
    PickedImage,
    pickFromLibrary,
    takePhoto,
} from "@/hooks/use-file-picker";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Button,
    Image,
    ScrollView,
    StyleSheet,
} from "react-native";

// Upload Screen Component
export default function UploadScreen() {
  const [selectedImage, setSelectedImage] = useState<PickedImage | null>(null);
  const [loading, setLoading] = useState(false);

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

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="title">Upload Resume</ThemedText>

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
