/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#191c1d',
    background: '#f8f9fa',
    backgroundElement: '#edeeef',
    backgroundSelected: '#d8e2ff',
    textSecondary: '#424753',
    primary: '#4285f4', // Google Blue
    secondary: '#34a853', // Google Green
    tertiary: '#ea4335', // Google Red
    error: '#ba1a1a',
    outline: '#727785',
    card: '#ffffff',
  },
  dark: {
    text: '#e1e3e4',
    background: '#191c1d',
    backgroundElement: '#2e3132',
    backgroundSelected: '#004494',
    textSecondary: '#c2c6d5',
    primary: '#adc6ff',
    secondary: '#89fa9b',
    tertiary: '#ffb4a9',
    error: '#ffdad6',
    outline: '#8e9099',
    card: '#202124',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
