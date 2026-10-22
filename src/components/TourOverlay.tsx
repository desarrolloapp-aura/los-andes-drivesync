import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { CustomIcon } from './CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';

interface TourOverlayProps {
  step: number;
  totalSteps: number;
  title: string;
  description: string;
  onNext: () => void;
  onSkip: () => void;
  iconName?: string;
  topOffset?: number;
  bottomOffset?: number;
  pointerDirection?: 'up' | 'down';
  holeRect?: { top: number, left: number, width: number, height: number, borderRadius?: number };
}

export function TourOverlay({
  step, totalSteps, title, description, onNext, onSkip,
  iconName = 'rocket_launch', topOffset, bottomOffset, pointerDirection = 'down', holeRect
}: TourOverlayProps) {
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const { width, height } = Dimensions.get('window');

  // Simple animation for the floating tooltip
  const floatAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -8, duration: 2000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ])
    ).start();
  }, [floatAnim]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Dark Backdrop with Hole */}
      <View style={StyleSheet.absoluteFill}>
        {holeRect ? (
          <>
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: holeRect.top, backgroundColor: 'rgba(0,0,0,0.7)' }} />
            <View style={{ position: 'absolute', top: holeRect.top + holeRect.height, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)' }} />
            <View style={{ position: 'absolute', top: holeRect.top, left: 0, width: holeRect.left, height: holeRect.height, backgroundColor: 'rgba(0,0,0,0.7)' }} />
            <View style={{ position: 'absolute', top: holeRect.top, left: holeRect.left + holeRect.width, right: 0, height: holeRect.height, backgroundColor: 'rgba(0,0,0,0.7)' }} />
            
            {/* Animated Pulse Ring inside the hole */}
            <View style={{
              position: 'absolute',
              top: holeRect.top, left: holeRect.left, width: holeRect.width, height: holeRect.height,
              borderWidth: 2, borderColor: 'white', borderRadius: holeRect.borderRadius || 12,
              opacity: 0.8
            }} />
          </>
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.7)' }]} />
        )}
      </View>

      {/* Tooltip Content */}
      <Animated.View style={[
        styles.tooltipContainer,
        { backgroundColor: colors.card, borderColor: colors.outline + '40' },
        topOffset !== undefined && { top: topOffset },
        bottomOffset !== undefined && { bottom: bottomOffset },
        { transform: [{ translateY: floatAnim }] }
      ]}>
        <View style={styles.tooltipHeader}>
          <View style={styles.tooltipBadgeContainer}>
            <CustomIcon name={iconName} size={20} color={colors.primary} />
            <View style={[styles.badge, { backgroundColor: colors.primary + '20' }]}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.badgeText, { color: colors.primary }]}>Paso {step} de {totalSteps}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onSkip}>
            <CustomIcon name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <Text maxFontSizeMultiplier={1.4} style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text maxFontSizeMultiplier={1.4} style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>

        <View style={styles.actions}>
          <TouchableOpacity onPress={onSkip} style={styles.skipBtn}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.skipText, { color: colors.primary }]}>Saltar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onNext} style={[styles.nextBtn, { backgroundColor: colors.primary }]}>
            <Text maxFontSizeMultiplier={1.4} style={styles.nextText}>Siguiente</Text>
            <CustomIcon name="chevron_right" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Pointer Arrow */}
        {pointerDirection === 'down' && (
          <View style={[styles.pointerDown, { backgroundColor: colors.card, borderBottomColor: colors.outline + '40', borderRightColor: colors.outline + '40' }]} />
        )}
        {pointerDirection === 'up' && (
          <View style={[styles.pointerUp, { backgroundColor: colors.card, borderTopColor: colors.outline + '40', borderLeftColor: colors.outline + '40' }]} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tooltipContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  tooltipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tooltipBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skipBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 8,
  },
  nextText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  pointerDown: {
    position: 'absolute',
    bottom: -8,
    left: '50%',
    marginLeft: -8,
    width: 16,
    height: 16,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
  pointerUp: {
    position: 'absolute',
    top: -8,
    left: '50%',
    marginLeft: -8,
    width: 16,
    height: 16,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
});
