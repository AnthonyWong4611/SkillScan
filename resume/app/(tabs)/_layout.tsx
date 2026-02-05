import { Tabs } from 'expo-router';
import React from 'react';

import { DesignTabBar } from '@/components/design-tab-bar';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <Tabs
      tabBar={(props) => <DesignTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tint,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Resume' }} />
      <Tabs.Screen name="upload" options={{ title: 'Scan' }} />
      <Tabs.Screen name="explore" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
