import { platformStyles } from '@/constants/platform-styles';
import { useTheme } from '@/contexts/ThemeProvider';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'document-text',
  history: 'documents',
  upload: 'scan',
  'recommended-jobs': 'briefcase',
  explore: 'person',
};

const TAB_LABELS: Record<string, string> = {
  index: 'Activity',
  history: 'Resumes',
  upload: 'Scan',
  'recommended-jobs': 'Jobs',
  explore: 'Profile',
};

const NOTCH_R = 40;
const TAB_BAR_TOP_PADDING = 16;
const CENTER_SLOT_WIDTH = 84;

export function DesignTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const horizontalPadding = Math.max(18, Math.min(28, screenWidth * 0.05));
  const sideTabWidth = Math.max(
    48,
    Math.min(84, Math.floor((screenWidth - horizontalPadding * 2 - CENTER_SLOT_WIDTH) / 4))
  );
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

  return (
    <View
      className="flex-row items-end justify-between"
      style={{
        paddingHorizontal: horizontalPadding,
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
              style={{ width: CENTER_SLOT_WIDTH }}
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
        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            className="items-center justify-end pb-1"
            style={{ width: sideTabWidth }}
            activeOpacity={0.7}
          >
            <View className="mb-1">
              <Ionicons name={iconName} size={24} color={color} />
            </View>
            <Text
              className="text-[10px] font-semibold"
              style={{ color }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
