import '../global.css';

// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { ThemeProvider } from '@/contexts/ThemeProvider';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {

  return (
    <ThemeProvider>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            gestureEnabled: true,
            fullScreenGestureEnabled: Platform.OS === 'ios',
            headerStyle: {
              backgroundColor: '#fff',
            },
            headerTintColor: '#0F172A',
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
        <StatusBar style="auto" />
      </View>
    </ThemeProvider>
  );
}
