import { Text, type TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
  className?: string;
};

const TYPE_CLASSNAMES: Record<NonNullable<ThemedTextProps['type']>, string> = {
  default: 'text-base leading-6',
  defaultSemiBold: 'text-base leading-6 font-semibold',
  title: 'text-3xl font-bold leading-8',
  subtitle: 'text-xl font-bold',
  link: 'text-base leading-8 text-[#0a7ea4]',
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  className,
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const typeClassName = TYPE_CLASSNAMES[type];
  const colorStyle = type === 'link' ? {} : { color };

  return (
    <Text
      className={[typeClassName, className].filter(Boolean).join(' ')}
      style={[colorStyle, style]}
      {...rest}
    />
  );
}
