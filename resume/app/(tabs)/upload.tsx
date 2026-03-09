import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as MediaLibrary from "expo-media-library";
import { router } from "expo-router";

import {
  pickDocument,
  takePhoto,
} from "@/hooks/use-file-picker";

type Asset = {
  id: string;
  uri: string;
};

export default function UploadScreen() {
  const [images, setImages] = useState<Asset[]>([]);

  useEffect(() => {
    loadImages();
  }, []);

  const loadImages = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") return;

    const { assets } = await MediaLibrary.getAssetsAsync({
      mediaType: MediaLibrary.MediaType.photo,
      first: 60,
    });

    const formatted = await Promise.all(
      assets.map(async (a) => {
        const info = await MediaLibrary.getAssetInfoAsync(a.id);
        return {
          id: a.id,
          uri: info.localUri || a.uri,
        };
      })
    );

    setImages(formatted);
  };

  const handleImageSelect = (uri: string) => {
    router.push({
      pathname: "/LoadingScreen",
      params: {
        uri,
        type: "image",
      },
    });
  };

  const handleTakePhoto = async () => {
    const file = await takePhoto();
    if (!file) return;

    router.push({
      pathname: "/LoadingScreen",
      params: {
        uri: file.uri,
        name: file.name,
        type: file.mimeType,
      },
    });
  };

  const handlePickDocument = async () => {
    const file = await pickDocument();
    if (!file) return;

    router.push({
      pathname: "/LoadingScreen",
      params: {
        uri: file.uri,
        name: file.name,
        type: file.mimeType,
      },
    });
  };

  const data = [
    { id: "camera" },
    { id: "file" },
    ...images
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="close" size={26} />
        <Text style={styles.title}>Upload Resume</Text>
        <TouchableOpacity onPress={handlePickDocument}>
          <Ionicons name="document-text" size={26} />
        </TouchableOpacity>
      </View>

      {/* Image Grid */}
      <FlatList
        data={data}
        numColumns={3}
        keyExtractor={(item: any) => item.id}
        renderItem={({ item }: any) => {
          if (item.id === "camera") {
            return (
              <TouchableOpacity
                style={styles.cameraTile}
                onPress={handleTakePhoto}
              >
                <Ionicons name="camera" size={32} color="white" />
                <Text style={styles.tileText}>Camera</Text>
              </TouchableOpacity>
            );
          }

          if (item.id === "file") {
            return (
              <TouchableOpacity
                style={styles.cameraTile}
                onPress={handlePickDocument}
              >
                <Ionicons name="document-text" size={32} color="white" />
                <Text style={styles.tileText}>File</Text>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity
              style={styles.imageTile}
              onPress={() => handleImageSelect(item.uri)}
            >
              <Image source={{ uri: item.uri }} style={styles.image} />
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
    paddingTop: 60,

  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },

  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },

  cameraTile: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
    backgroundColor: "#111",
    alignItems: "center",
    justifyContent: "center",
  },
  
  tileText: {
    color: "white",
    fontSize: 12,
    marginTop: 6,
  },

  imageTile: {
    flex: 1,
    aspectRatio: 1,
    margin: 2,
  },

  image: {
    width: "100%",
    height: "100%",
  },
});