import { platformStyles } from '@/constants/platform-styles';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useWindowDimensions } from 'react-native';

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
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const tint = colors.tint as string;
  const inactive = colors.tabIconDefault ?? '#94A3B8';
  const barBg = Platform.OS === 'ios' ? '#fff' : '#fff';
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
      className="flex-row items-end justify-around px-12"
      style={{
        paddingBottom: Math.max(insets.bottom, 16) + 8,
        paddingTop: TAB_BAR_TOP_PADDING,
        backgroundColor: 'transparent',
      }}
    >
      <View style={[StyleSheet.absoluteFill, { height: h }]} pointerEvents="none">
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
              activeOpacity={0.85}
            >
              <View
                className="w-16 h-16 rounded-full items-center justify-center border-4 border-white"
                style={[platformStyles.shadowCardTint, { backgroundColor: tint, shadowColor: tint }]}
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
