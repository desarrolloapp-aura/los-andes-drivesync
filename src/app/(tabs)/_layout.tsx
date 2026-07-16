import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { useColorScheme, View, TouchableOpacity } from 'react-native';
import { Colors } from '@/constants/theme';
import { CustomIcon } from '@/components/CustomIcon';

export default function TabLayout() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.backgroundElement,
          borderTopColor: colors.outline + '20',
          height: 80,
          paddingBottom: 16,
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
        headerStyle: {
          backgroundColor: colors.card,
          borderBottomWidth: 1,
          borderBottomColor: colors.outline + '20',
        },
        headerTitleStyle: {
          color: colors.primary,
          fontWeight: 'bold',
          fontSize: 20,
        },
        headerTintColor: colors.primary,
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          headerTitle: 'DriveSync',
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="home" size={24} color={color} />
          ),
          headerRight: () => (
            <View style={{ flexDirection: 'row', marginRight: 16 }}>
              <TouchableOpacity onPress={() => router.push('/error-screen')}>
                <CustomIcon name="warning" size={22} color={colors.tertiary} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="files"
        options={{
          title: 'Files',
          headerTitle: 'Mis Archivos',
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="folder_open" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          headerTitle: 'Buscar en DriveSync',
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="search" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="updates"
        options={{
          title: 'Settings',
          headerTitle: 'Configuración',
          tabBarIcon: ({ color, focused }) => (
            <CustomIcon name="settings" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
