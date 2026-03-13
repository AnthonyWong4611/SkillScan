import { platformStyles } from '@/constants/platform-styles';
import { uiPatterns } from '@/constants/ui-patterns';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export type ActionCardIconType = 'warning' | 'bulb' | 'create';

type DesignActionCardProps = {
  title: string;
  description: string;
  iconType: ActionCardIconType;
  colorClass: 'red' | 'amber' | 'blue';
  onPress?: () => void;
};

const iconMap = {
  warning: 'warning' as const,
  bulb: 'bulb-outline' as const,
  create: 'create-outline' as const,
};

const colorMap = {
  red: { bg: '#FEE2E2', icon: '#DC2626' },
  amber: { bg: '#FEF3C7', icon: '#D97706' },
  blue: { bg: '#DBEAFE', icon: '#2563EB' },
};

export function DesignActionCard({
  title,
  description,
  iconType,
  colorClass,
  onPress,
}: DesignActionCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const borderColor = (colors as any).slate?.[100] ?? '#E2E8F0';
  const c = colorMap[colorClass];

  return (
    <TouchableOpacity
      className={uiPatterns.listCard}
      style={[
        {
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor,
        },
        platformStyles.shadowCardSubtle,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View className="flex-row items-center">
        <View
          className={`${uiPatterns.iconTile} mr-4`}
          style={{ backgroundColor: c.bg }}
        >
          <Ionicons name={iconMap[iconType]} size={20} color={c.icon} />
        </View>
        <View className="flex-1">
          <Text className="text-[15px] font-semibold mb-0.5" style={{ color: colors.text }}>
            {title}
          </Text>
          <Text
            className="text-xs leading-[18px]"
            style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
            numberOfLines={2}
          >
            {description}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={(colors as any).slate?.[400] ?? '#94A3B8'}
        />
      </View>
    </TouchableOpacity>
  );
}
