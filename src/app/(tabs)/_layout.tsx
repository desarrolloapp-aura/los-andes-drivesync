import { Tabs, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { useColorScheme, View, TouchableOpacity, Image } from 'react-native';
import { Colors } from '@/constants/theme';
import { CustomIcon } from '@/components/CustomIcon';
import { useNotifications } from '@/context/NotificationContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSync } from '@/context/SyncContext';

export default function TabLayout() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const { unreadCount } = useNotifications();
  const insets = useSafeAreaInsets();
  const { startSync, backgroundSync, selectedDriveFolders, isSyncing, isPaused } = useSync();

  const hasColdStarted = useRef(false);
  useEffect(() => {
    if (backgroundSync && selectedDriveFolders.length > 0 && !hasColdStarted.current) {
      hasColdStarted.current = true;
      setTimeout(() => {
        if (!isPaused && !isSyncing) {
          startSync();
        }
      }, 1000); // Wait a second for tab transition to finish smoothly
    }
  }, [backgroundSync, selectedDriveFolders, isPaused, isSyncing, startSync]);

  const LogoHeader = () => (
    <View style={{ flex: 1, justifyContent: 'center', height: 80 }}>
      <Image 
        source={require('../../../assets/images/aura-logo.png')} 
        style={{ width: 240, height: 56, resizeMode: 'contain', marginLeft: -60 }}
      />
    </View>
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.backgroundElement,
          borderTopColor: colors.outline + '20',
          height: 60 + insets.bottom,
          paddingBottom: Math.max(10, insets.bottom),
          paddingTop: 8,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        tabBarAllowFontScaling: false,
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomWidth: 0,
          elevation: 0, // Remove shadow on Android
          shadowOpacity: 0, // Remove shadow on iOS
          height: 90, // Increased height for larger logo
        },
        headerTitleStyle: {
          color: colors.primary,
          fontWeight: 'bold',
          fontSize: 20,
        },
        headerTitleAllowFontScaling: false,
        headerTintColor: colors.primary,
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Inicio',
          headerTitle: LogoHeader,
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="home" size={24} color={color} />
          ),
          headerRight: () => (
            <View style={{ flexDirection: 'row', marginRight: 16, gap: 16 }}>
              <TouchableOpacity onPress={() => router.push('/notifications')} style={{ position: 'relative' }}>
                <CustomIcon name="notifications" size={22} color={colors.primary} />
                {unreadCount > 0 && (
                  <View style={{
                    position: 'absolute',
                    right: -2,
                    top: -2,
                    backgroundColor: colors.error,
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    borderWidth: 1,
                    borderColor: colors.card
                  }} />
                )}
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="files"
        options={{
          title: 'Archivos',
          headerTitle: LogoHeader,
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="folder_open" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Buscar',
          headerTitle: LogoHeader,
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="search" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="updates"
        options={{
          title: 'Ajustes',
          headerTitle: LogoHeader,
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="settings" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
