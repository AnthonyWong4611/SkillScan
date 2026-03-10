import { platformStyles } from '@/constants/platform-styles';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

import { ScoreGauge } from './score-gauge';

type ResumeStrengthCardProps = {
  score: number | null;
  /** Show overall summary + "areas to improve" badge (feedback/detail screen) */
  variant?: 'home' | 'detail';
  overall?: string;
  improvementsCount?: number;
  children?: React.ReactNode;
};

export function ResumeStrengthCard({
  score,
  variant = 'home',
  overall,
  improvementsCount = 0,
  children,
}: ResumeStrengthCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const borderColor = (colors as any).slate?.[100] ?? '#E2E8F0';
  const displayScore = score ?? 80;
  const hasScore = score != null;

  const marginClass = variant === 'detail' ? 'mb-5' : 'mb-8';

  return (
    <View
      className={`rounded-[32px] p-6 ${marginClass} items-center overflow-hidden`}
      style={[
        {
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor,
        },
        platformStyles.shadowCard,
      ]}
    >
      <Text
        className="text-sm font-medium mb-4 z-[1]"
        style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
      >
        Resume Strength
      </Text>
      <View className="mb-4 z-[1] items-center justify-center">
        {hasScore ? (
          <ScoreGauge score={displayScore} />
        ) : (
          <>
            <Text className="text-5xl font-bold" style={{ color: colors.text }}>
              —
            </Text>
            <Text
              className="text-xs font-semibold mt-1 uppercase tracking-wider"
              style={{ color: (colors as any).slate?.[500] ?? '#64748B' }}
            >
              No score
            </Text>
          </>
        )}
      </View>
      {variant === 'detail' && improvementsCount > 0 && (
        <View className="flex-row items-center self-start bg-amber-50 px-3 py-1.5 rounded-[20px] gap-1.5 mb-4 z-[1]">
          <Ionicons name="alert-circle" size={14} color="#B45309" />
          <Text className="text-xs font-semibold text-amber-700">
            {improvementsCount} area
            {improvementsCount !== 1 ? 's' : ''} to improve
          </Text>
        </View>
      )}
      {variant === 'detail' && overall != null && overall !== '' && (
        <Text
          className="text-base leading-6 text-left w-full z-[1]"
          style={{ color: colors.text }}
        >
          {overall}
        </Text>
      )}
      {children}
    </View>
  );
}
