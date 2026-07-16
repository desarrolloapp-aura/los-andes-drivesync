import { Stack } from 'expo-router';
import { ThemeProvider, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { useColorScheme, TouchableOpacity, Text } from 'react-native';
import { SyncProvider } from '@/context/SyncContext';
import { AuthProvider } from '@/context/AuthContext';
import { Colors } from '@/constants/theme';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

// Prevent splash screen from hiding automatically
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const customNavigationTheme = {
    ...(colorScheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(colorScheme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.outline,
    },
  };

  useEffect(() => {
    // Hide splash screen since we are using system default fonts
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <AuthProvider>
      <SyncProvider>
        <ThemeProvider value={customNavigationTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="sync-setup" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '' }} />
            <Stack.Screen 
              name="sync-progress" 
              options={{ 
                headerShown: true, 
                title: 'Progreso de Sincronización',
                headerStyle: { backgroundColor: colors.card },
                headerTintColor: colors.text,
              }} 
            />
            <Stack.Screen 
              name="error-screen" 
              options={({ navigation }) => ({ 
                headerShown: true, 
                title: 'Resolución de Conflictos',
                headerStyle: { backgroundColor: colors.card },
                headerTintColor: colors.text,
                headerBackTitle: '',
                headerBackVisible: false,
                headerLeft: () => (
                  <TouchableOpacity onPress={() => navigation.goBack()} style={{ paddingRight: 16 }}>
                    <Text style={{ fontSize: 28, color: colors.primary, lineHeight: 32 }}>‹</Text>
                  </TouchableOpacity>
                ),
              })} 
            />
          </Stack>
        </ThemeProvider>
      </SyncProvider>
    </AuthProvider>
  );
}
