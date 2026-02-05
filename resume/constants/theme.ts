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
    background: '#fff',
    tint: tintColorLight,
    icon: '#64748B',
    tabIconDefault: '#94A3B8',
    tabIconSelected: tintColorLight,
    surface: '#F8FAFC',
    card: '#FAFBFC',
    // Design system (slate/indigo)
    slate: {
      50: '#F8FAFC',
      100: '#F1F5F9',
      400: '#94A3B8',
      500: '#64748B',
      600: '#475569',
      700: '#334155',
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
    slate: {},
    indigo: {},
    orange: {},
    red: {},
    amber: {},
    blue: {},
    green: {},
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
