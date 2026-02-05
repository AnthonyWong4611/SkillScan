import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const RADIUS = 72;
const STROKE = 12;
const NORMALIZED_R = RADIUS - STROKE;
const CIRCUMFERENCE = NORMALIZED_R * 2 * Math.PI;
const SIZE = RADIUS * 2;

export function getScoreLabel(score: number): string {
  if (score <= 40) return 'Needs work';
  if (score <= 70) return 'Good';
  return 'Strong';
}

type ScoreGaugeProps = {
  score: number;
  size?: number;
};

export function ScoreGauge({ score, size = SIZE }: ScoreGaugeProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const tint = colors.tint as string;
  const trackColor = (colors as any).slate?.['100'] ?? '#F1F5F9';
  const strokeDashoffset =
    CIRCUMFERENCE - (Math.min(100, Math.max(0, score)) / 100) * CIRCUMFERENCE;

  return (
    <View
      className="items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Svg
        width={size}
        height={size}
        style={StyleSheet.absoluteFill}
        transform={[{ rotate: '-90deg' }]}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={NORMALIZED_R}
          stroke={trackColor}
          strokeWidth={STROKE}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={NORMALIZED_R}
          stroke={tint}
          strokeWidth={STROKE}
          fill="transparent"
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </Svg>
      <View className="items-center justify-center">
        <Text
          className="text-4xl font-bold tracking-tight"
          style={{ color: colors.text }}
        >
          {Math.round(score)}
        </Text>
        <Text
          className="text-[11px] font-semibold uppercase tracking-wider mt-0.5"
          style={{ color: tint }}
        >
          {getScoreLabel(score)}
        </Text>
      </View>
    </View>
  );
}
