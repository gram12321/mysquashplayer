import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { MD3DarkTheme, PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '../ui/theme/styles';

const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colors.accent,
    onPrimary: colors.onAccent,
    primaryContainer: colors.accentSoft,
    onPrimaryContainer: colors.ink,
    secondary: colors.accent,
    onSecondary: colors.onAccent,
    secondaryContainer: colors.raised,
    onSecondaryContainer: colors.ink,
    background: colors.background,
    onBackground: colors.ink,
    surface: colors.surface,
    onSurface: colors.ink,
    surfaceVariant: colors.raised,
    onSurfaceVariant: colors.muted,
    outline: colors.border,
    outlineVariant: colors.border,
    error: colors.error,
    onError: colors.errorSurface,
    errorContainer: colors.errorSurface,
    onErrorContainer: colors.error,
    elevation: { ...MD3DarkTheme.colors.elevation, level1: colors.surface, level2: colors.raised, level3: colors.raised, level4: colors.raised, level5: colors.raised },
  },
};

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const style = document.createElement('style');
    style.textContent = `* { scrollbar-width: thin; scrollbar-color: ${colors.border} ${colors.surface}; }
      *::-webkit-scrollbar { width: 8px; height: 8px; }
      *::-webkit-scrollbar-track { background: ${colors.surface}; }
      *::-webkit-scrollbar-thumb { background: ${colors.border}; border-radius: 8px; }`;
    document.head.appendChild(style);
    const flags = document.createElement('link');
    flags.rel = 'stylesheet';
    flags.href = 'https://cdn.jsdelivr.net/npm/flag-icons@6.6.6/css/flag-icons.min.css';
    document.head.appendChild(flags);
    return () => { style.remove(); flags.remove(); };
  }, []);
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }} />
      </PaperProvider>
    </SafeAreaProvider>
  );
}
