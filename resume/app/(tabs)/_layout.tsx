import { Tabs } from 'expo-router';
import React from 'react';
import { DesignTabBar } from '@/components/design-tab-bar';
import { useTheme } from '@/contexts/ThemeProvider';

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      initialRouteName="index"
      tabBar={(props) => <DesignTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tint,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Activity' }} />
      <Tabs.Screen name="history" options={{ title: 'My Resumes' }} />
      <Tabs.Screen name="upload" options={{ title: 'Scan' }} />
      <Tabs.Screen
        name="recommended-jobs"
        options={{ title: 'Recommended Jobs' }}
      />
      <Tabs.Screen name="explore" options={{ title: 'Profile' }} />
    </Tabs>
  );
}