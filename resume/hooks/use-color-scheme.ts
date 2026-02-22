import { useContext } from 'react';
import { useColorScheme as UseRNColorScheme } from 'react-native';
import { ThemeContext } from '@/contexts/ThemeProvider';

export function useColorScheme() {
  const context = useContext(ThemeContext);
  const system = UseRNColorScheme() ?? 'light';
  return context?.theme ?? system;
}
