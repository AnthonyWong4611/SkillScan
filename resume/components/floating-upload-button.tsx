import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";

type PickedFile = { uri: string; name: string; size?: number; mimeType?: string };

type Props = {
  onPicked?: (file: PickedFile) => void;
};

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

export default function FloatingUploadButton({ onPicked }: Props) {
  const [btnSize, setBtnSize] = useState({ w: 0, h: 0 });

  const margin = 10;
  const startX = margin;
  const startY = SCREEN_H / 2 - 40;

  const pos = useRef(new Animated.ValueXY({ x: startX, y: startY })).current;
  const last = useRef({ x: startX, y: startY });

  const clamp = (v: number, min: number, max: number) =>
    Math.max(min, Math.min(v, max));

  const pickPdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;
      const file = result.assets?.[0];
      if (!file) return;

      const isPdf =
        file.mimeType === "application/pdf" ||
        file.name?.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        Alert.alert("Please select a PDF file.");
        return;
      }

      onPicked?.({
        uri: file.uri,
        name: file.name ?? "resume.pdf",
        size: file.size,
        mimeType: file.mimeType,
      });
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message ?? "Unknown error");
    }
  };

  const snapToSidebar = (rawX: number, rawY: number) => {
    const maxX = SCREEN_W - btnSize.w - margin;
    const maxY = SCREEN_H - btnSize.h - margin;

    const clampedY = clamp(rawY, margin, maxY);

    const mid = SCREEN_W / 2;
    const targetX = rawX + btnSize.w / 2 < mid ? margin : maxX;

    last.current = { x: targetX, y: clampedY };

    Animated.spring(pos, {
      toValue: { x: targetX, y: clampedY },
      useNativeDriver: false,
    }).start();
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
        onPanResponderGrant: () => {
          pos.setOffset({ x: last.current.x, y: last.current.y });
          pos.setValue({ x: 0, y: 0 });
        },
        onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_, g) => {
          pos.flattenOffset();
          const rawX = last.current.x + g.dx;
          const rawY = last.current.y + g.dy;
          snapToSidebar(rawX, rawY);
        },
      }),
    [btnSize.h, btnSize.w, pos]
  );

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ translateX: pos.x }, { translateY: pos.y }] },
      ]}
      {...panResponder.panHandlers}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setBtnSize({ w: width, h: height });
        snapToSidebar(last.current.x, last.current.y);
      }}
    >
      <Pressable onPress={pickPdf} style={styles.fab} android_ripple={{ color: "#222" }}>
        <Ionicons name="document-text-outline" size={22} color="#fff" />
        <Text style={styles.label}>Upload PDF</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    top: 0,
    zIndex: 9999,
    elevation: 10,
  },
  fab: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: "#111",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 10,
    paddingBottom: 8,

    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  label: {
    marginTop: 6,
    fontSize: 11,
    color: "#fff",
    fontWeight: "600",
  },
});
