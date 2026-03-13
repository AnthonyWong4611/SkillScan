import {
  ALLOWED_TYPES_LABEL,
  MAX_RESUME_SIZE_BYTES,
  MAX_RESUME_SIZE_LABEL,
} from "@/constants/api";
import { platformStyles } from "@/constants/platform-styles";
import { useTheme } from "@/contexts/ThemeProvider";
import {
  PickedImage,
  pickDocument,
  takePhoto,
} from "@/hooks/use-file-picker";
import {
  setPendingUploadFile,
  setSourceUploadFile,
} from "@/utils/pendingUpload";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import * as MediaLibrary from "expo-media-library";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type GalleryAsset = {
  id: string;
  uri: string;
  filename?: string;
};

type UploadTile = { id: "camera" } | { id: "file" } | GalleryAsset;

export default function UploadScreen() {
  const { colors } = useTheme();
  const [images, setImages] = useState<GalleryAsset[]>([]);
  const [selectedFile, setSelectedFile] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const slate = (colors as any).slate ?? {};
  const tint = colors.tint as string;
  const cardBg = colors.card ?? colors.background;
  const surfaceBg = colors.surface ?? colors.background;
  const helper = slate[500] ?? "#64748B";
  const divider = slate[100] ?? "#E2E8F0";

  useEffect(() => {
    void loadImages();
  }, []);

  useFocusEffect(
    useCallback(() => {
      setSubmitting(false);
    }, []),
  );

  const loadImages = async () => {
    try {
      const permission =
        Platform.OS === "android"
          ? await MediaLibrary.requestPermissionsAsync(false, ["photo"])
          : await MediaLibrary.requestPermissionsAsync();

      if (permission.status !== "granted") return;

      const { assets } = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.photo,
        first: 60,
      });

      const formatted = await Promise.all(
        assets.map(async (asset) => {
          const info = await MediaLibrary.getAssetInfoAsync(asset.id);
          return {
            id: asset.id,
            uri: info.localUri || asset.uri,
            filename: asset.filename,
          };
        }),
      );

      setImages(formatted);
    } catch {
      Alert.alert("Photo Access Unavailable", "We couldn't load recent photos.");
    }
  };

  const rememberWebFile = (file: File | null) => {
    if (Platform.OS !== "web") return;
    setPendingUploadFile(file);
    setSourceUploadFile(file);
  };

  const selectFile = (file: PickedImage) => {
    if (file.size != null && file.size > MAX_RESUME_SIZE_BYTES) {
      Alert.alert(
        "File Too Large",
        `Maximum size is ${MAX_RESUME_SIZE_LABEL}.`,
      );
      return;
    }

    setSelectedFile(file);
    rememberWebFile(file.file ?? null);
  };

  const handleGallerySelect = (asset: GalleryAsset) => {
    selectFile({
      uri: asset.uri,
      name: asset.filename ?? `photo-${asset.id}.jpg`,
      mimeType: "image/jpeg",
    });
  };

  const handleTakePhoto = async () => {
    try {
      setPicking(true);
      const file = await takePhoto();
      if (file) selectFile(file);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to take photo",
      );
    } finally {
      setPicking(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      setPicking(true);
      const file = await pickDocument();
      if (file) selectFile(file);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to pick file",
      );
    } finally {
      setPicking(false);
    }
  };

  const handleAnalyze = () => {
    if (!selectedFile || submitting) return;
    setSubmitting(true);
    router.push({
      pathname: "/LoadingScreen",
      params: {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.mimeType,
      },
    });
  };

  const handleClear = () => {
    setSelectedFile(null);
    rememberWebFile(null);
  };

  const fileName = selectedFile?.name?.toLowerCase() || "";
  const isPdf =
    selectedFile?.mimeType === "application/pdf" || fileName.endsWith(".pdf");
  const data: UploadTile[] = [{ id: "camera" }, { id: "file" }, ...images];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Upload Resume</Text>
      </View>

      <Text style={[styles.subtitle, { color: helper }]}>
        {ALLOWED_TYPES_LABEL}. Max size: {MAX_RESUME_SIZE_LABEL}.
      </Text>

      {selectedFile ? (
        <View
          style={[
            styles.previewCard,
            { backgroundColor: cardBg, borderColor: divider },
            platformStyles.shadowFileCard,
          ]}
        >
          {isPdf ? (
            <View style={[styles.pdfPreview, { backgroundColor: surfaceBg }]}>
              <Ionicons name="document-text" size={28} color={tint} />
              <Text style={[styles.previewName, { color: colors.text }]}>
                {selectedFile.name}
              </Text>
            </View>
          ) : (
            <Image
              source={{ uri: selectedFile.uri }}
              style={[styles.previewImage, { backgroundColor: surfaceBg }]}
            />
          )}

          <TouchableOpacity
            style={[
              styles.primaryButton,
              { backgroundColor: tint },
              platformStyles.shadowCardTint,
            ]}
            onPress={handleAnalyze}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>Scan This Resume</Text>
            )}
          </TouchableOpacity>

          <Text style={[styles.helperText, { color: helper }]}>
            Tap another photo, Camera, or File below to replace this selection.
          </Text>

          <TouchableOpacity
            onPress={handleClear}
            style={[
              styles.clearButton,
              { backgroundColor: surfaceBg, borderColor: divider },
            ]}
          >
            <Text style={[styles.clearButtonText, { color: colors.text }]}>
              Clear selection
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={data}
        numColumns={3}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => {
          if (item.id === "camera") {
            return (
              <TouchableOpacity
                style={[
                  styles.actionTile,
                  { backgroundColor: cardBg, borderColor: divider },
                ]}
                onPress={handleTakePhoto}
              >
                <Ionicons name="camera" size={30} color={tint} />
                <Text style={[styles.tileText, { color: colors.text }]}>
                  Camera
                </Text>
              </TouchableOpacity>
            );
          }

          if (item.id === "file") {
            return (
              <TouchableOpacity
                style={[
                  styles.actionTile,
                  { backgroundColor: cardBg, borderColor: divider },
                ]}
                onPress={handlePickDocument}
              >
                <Ionicons name="document-text" size={30} color={tint} />
                <Text style={[styles.tileText, { color: colors.text }]}>
                  File
                </Text>
              </TouchableOpacity>
            );
          }

          if (!("uri" in item)) {
            return null;
          }

          return (
            <TouchableOpacity
              style={styles.imageTile}
              onPress={() => handleGallerySelect(item)}
            >
              <Image source={{ uri: item.uri }} style={styles.image} />
            </TouchableOpacity>
          );
        }}
      />

      {picking ? (
        <View style={[styles.overlay, { backgroundColor: `${colors.background}E6` }]}>
          <ActivityIndicator size="large" color={tint} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 56,
    paddingHorizontal: 16,
  },
  header: {
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 12,
    marginTop: 12,
    marginBottom: 12,
  },
  previewCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
  },
  previewImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    marginBottom: 12,
  },
  pdfPreview: {
    height: 120,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    gap: 8,
  },
  previewName: {
    fontSize: 14,
    fontWeight: "600",
    paddingHorizontal: 12,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  helperText: {
    fontSize: 12,
    marginTop: 10,
    textAlign: "center",
  },
  clearButton: {
    marginTop: 8,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  clearButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 120,
  },
  row: {
    gap: 4,
  },
  actionTile: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  tileText: {
    fontSize: 12,
    marginTop: 6,
  },
  imageTile: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
    borderRadius: 14,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
