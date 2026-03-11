import '../global.css';

// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { ThemeProvider, useTheme } from '@/contexts/ThemeProvider';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootNavigator() {
  const { colors, theme } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack
        screenOptions={{
          gestureEnabled: true,
          fullScreenGestureEnabled: Platform.OS === 'ios',
          contentStyle: {
            backgroundColor: colors.background,
          },
          headerStyle: {
            backgroundColor: colors.card,
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: 17,
          },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen
          name="(auth)"
          options={{
            headerShown: false,
            gestureEnabled: false,
            headerBackVisible: false,
          }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            gestureEnabled: false,
            headerBackVisible: false,
          }}
        />
        <Stack.Screen
          name="feedback"
          options={{ headerShown: true, title: 'Feedback' }}
        />
        <Stack.Screen
          name="profile"
          options={{ headerShown: true, title: 'Edit Profile' }}
        />
        <Stack.Screen
          name="history"
          options={{ headerShown: true, title: 'My Resumes' }}
        />
        <Stack.Screen
          name="recommended-jobs"
          options={{ headerShown: true, title: 'Job Recommendations' }}
        />
        <Stack.Screen
          name="LoadingScreen"
          options={{
            headerShown: true,
            title: 'Analyzing',
          }}
        />
        <Stack.Screen
          name="modal"
          options={{ presentation: 'modal', title: 'Modal' }}
        />
      </Stack>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  );
}
