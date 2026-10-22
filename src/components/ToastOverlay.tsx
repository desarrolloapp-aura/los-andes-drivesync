import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated, TouchableOpacity, useColorScheme, Platform } from 'react-native';
import { useNotifications } from '@/context/NotificationContext';
import { CustomIcon } from './CustomIcon';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const ToastOverlay = () => {
  const { activeToast, clearToast } = useNotifications();
  const translateY = useRef(new Animated.Value(-150)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (activeToast) {
      // Animate in
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: insets.top > 0 ? insets.top + 10 : 40,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto dismiss after 4 seconds
      const timer = setTimeout(() => {
        dismiss();
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, [activeToast, insets.top]);

  const dismiss = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -150,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      clearToast();
    });
  };

  const handlePress = () => {
    dismiss();
    router.push('/(tabs)/updates');
  };

  if (!activeToast) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          opacity,
          backgroundColor: colors.card,
          borderColor: colors.outline + '40',
          shadowColor: '#000',
        },
      ]}
    >
      <TouchableOpacity activeOpacity={0.8} style={styles.content} onPress={handlePress}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primary + '20' }]}>
          <CustomIcon name="notifications" size={24} color={colors.primary} />
        </View>
        <View style={styles.textContainer}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {activeToast.title}
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.message, { color: colors.textSecondary }]} numberOfLines={2}>
            {activeToast.message}
          </Text>
        </View>
        <TouchableOpacity style={styles.closeButton} onPress={dismiss}>
          <CustomIcon name="close" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    zIndex: 9999,
    borderRadius: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  closeButton: {
    padding: 8,
    marginLeft: 8,
  },
});
