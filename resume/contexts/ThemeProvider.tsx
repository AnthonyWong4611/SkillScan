import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { Colors } from '@/constants/theme';
import { useColorScheme as useSystemColorScheme } from 'react-native'; // system scheme
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeType = 'light' | 'dark';
const THEME_STORAGE_KEY = 'theme';
const THEME_OVERRIDE_STORAGE_KEY = 'theme_override';

interface ThemeContextType {
  theme: ThemeType;
  toggleTheme: () => void;
  colors: typeof Colors.light;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const systemScheme = useSystemColorScheme();
  const systemTheme: ThemeType = systemScheme === 'dark' ? 'dark' : 'light';

  // Start from system preference; user override can replace this after hydration.
  const [theme, setTheme] = useState<ThemeType>(systemTheme);
  const [hydrated, setHydrated] = useState(false);
  const [hasManualOverride, setHasManualOverride] = useState(false);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const [saved, overrideFlag] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(THEME_OVERRIDE_STORAGE_KEY),
        ]);
        if (!mounted) return;

        const hasSavedOverride = overrideFlag === 'true';

        if (hasSavedOverride && (saved === 'light' || saved === 'dark')) {
          setTheme(saved);
          setHasManualOverride(true);
          return;
        }

        // No explicit saved override: follow current device system preference.
        setTheme(systemTheme);
        setHasManualOverride(false);
      } finally {
        if (mounted) setHydrated(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [systemTheme]);

  useEffect(() => {
    // Keep theme aligned with device preference unless user has manually chosen one.
    if (!hydrated || hasManualOverride) return;
    setTheme(systemTheme);
  }, [hydrated, hasManualOverride, systemTheme]);

  const toggleTheme = () => {
    setHasManualOverride(true);
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      AsyncStorage.multiSet([
        [THEME_STORAGE_KEY, next],
        [THEME_OVERRIDE_STORAGE_KEY, 'true'],
      ]).catch(() => {});
      return next;
    });
  };

  const colors = Colors[theme];

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Hook to use theme in any component
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
