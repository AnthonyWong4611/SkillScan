import { platformStyles } from '@/constants/platform-styles';
import { useTheme } from '@/contexts/ThemeProvider';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { router } from "expo-router";

import {
  pickDocument,
  pickFromLibrary,
  takePhoto,
} from '@/hooks/use-file-picker';

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'document-text',
  upload: 'scan',
  explore: 'person',
};

const TAB_LABELS: Record<string, string> = {
  index: 'Resume',
  upload: 'Scan',
  explore: 'Profile',
};

const NOTCH_R = 40;
const TAB_BAR_TOP_PADDING = 16;

export function DesignTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const tint = colors.tint as string;
  const inactive = colors.tabIconDefault ?? '#94A3B8';
  const barBg = colors.card ?? colors.background;

  const cx = screenWidth / 2;
  const h = 120;

  const path = [
    `M 0 0`,
    `L ${cx - NOTCH_R} 0`,
    `A ${NOTCH_R} ${NOTCH_R} 0 0 1 ${cx + NOTCH_R} 0`,
    `L ${screenWidth} 0`,
    `L ${screenWidth} ${h}`,
    `L 0 ${h}`,
    `Z`,
  ].join(' ');


  const handlePickFromLibrary = async () => {
    const file = await pickFromLibrary();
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

  const openUploadChooser = () => {
    Alert.alert(
      "Upload Resume",
      "Choose how to upload",
      [
        { text: "Camera", onPress: handleTakePhoto },
        { text: "Photo Library", onPress: handlePickFromLibrary },
        { text: "Upload File", onPress: handlePickDocument },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  return (
    <View
      className="flex-row items-end justify-around px-12"
      style={{
        paddingBottom: Math.max(insets.bottom, 16) + 8,
        paddingTop: TAB_BAR_TOP_PADDING,
        backgroundColor: barBg,
      }}
    >
      <View
        style={[StyleSheet.absoluteFill, { height: h, backgroundColor: barBg }]}
        pointerEvents="none"
      >
        <Svg width={screenWidth} height={h} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Path fill={barBg} d={path} />
        </Svg>
      </View>

      {state.routes.map((route, index) => {
        const isCenter = route.name === 'upload';
        const isFocused = state.index === index;

        const iconName = TAB_ICONS[route.name] ?? 'ellipse';
        const label = TAB_LABELS[route.name] ?? route.name;

        const onPress = () => {

          // NEW behavior for center scan button
          if (route.name === 'upload') {
            router.push("/upload");
            return;
          }

          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        if (isCenter) {
          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              className="items-center justify-end -mt-6 pb-1"
              activeOpacity={0.85}
            >
              <View
                className="w-16 h-16 rounded-full items-center justify-center border-4"
                style={[
                  platformStyles.shadowCardTint,
                  { backgroundColor: tint, shadowColor: tint, borderColor: barBg },
                ]}
              >
                <Ionicons name={iconName} size={28} color="#fff" />
              </View>
              <View className="h-3.5" />
            </TouchableOpacity>
          );
        }

        const color = isFocused ? tint : inactive;
        const indigo50 = (colors as { indigo?: { 50?: string } })?.indigo?.[50];

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            className="flex-1 items-center justify-end pb-1"
            activeOpacity={0.7}
          >
            <View
              className="p-2 rounded-xl mb-1"
              style={isFocused && indigo50 ? { backgroundColor: indigo50 } : undefined}
            >
              <Ionicons name={iconName} size={24} color={color} />
            </View>
            <Text className="text-[10px] font-semibold" style={{ color }}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}