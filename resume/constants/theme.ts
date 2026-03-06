/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#4F46E5'; // indigo-600 (design)
const tintColorDark = '#818CF8';

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#F3F6FA',
    tint: tintColorLight,
    icon: '#475569',
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorLight,
    surface: '#EDF2F7',
    card: '#FFFFFF',
    // Design system (slate/indigo)
    slate: {
      50: '#F1F5F9',
      100: '#E2E8F0',
      400: '#8495AA',
      500: '#526277',
      600: '#334155',
      700: '#1E293B',
      900: '#0F172A',
    },
    indigo: {
      50: '#EEF2FF',
      100: '#E0E7FF',
      600: '#4F46E5',
    },
    orange: { 50: '#FFF7ED', 700: '#C2410C' },
    red: { 100: '#FEE2E2', 600: '#DC2626' },
    amber: { 100: '#FEF3C7', 600: '#D97706' },
    blue: { 100: '#DBEAFE', 600: '#2563EB' },
    green: { 100: '#D1FAE5', 600: '#059669' },
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    surface: '#1C1E21',
    card: '#1E2125',
    slate: {
        50: '#1C1E21',
        100: '#2A2C2F',
        400: '#5A5D63',
        500: '#7A7D85',
        600: '#9BA1A6',
        700: '#B0B4B8',
        900: '#ECEDEE',
      },
      indigo: { 50: '#1E1F2C', 100: '#2A2C3F', 600: '#818CF8' },
      orange: { 50: '#2A1C16', 700: '#F97316' },
      red: { 100: '#2C1C1C', 600: '#EF4444' },
      amber: { 100: '#2A2416', 600: '#F59E0B' },
      blue: { 100: '#1C2435', 600: '#3B82F6' },
      green: { 100: '#1C352A', 600: '#10B981' },
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
