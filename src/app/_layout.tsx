import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { colors } from '@/components/theme';
import { migrate } from '@/lib/db';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { syncNotifications, useNotificationTap } from '@/lib/notifications';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="pawtalky.db" onInit={migrate}>
      <I18nProvider>
        <StatusBar style="dark" />
        <Navigation />
      </I18nProvider>
    </SQLiteProvider>
  );
}

function Navigation() {
  const db = useSQLiteContext();
  const { t, lang } = useI18n();
  useNotificationTap();

  useEffect(() => {
    // Also on every return to the app: only a limited window is scheduled ahead.
    syncNotifications(db, lang);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncNotifications(db, lang);
    });
    return () => subscription.remove();
  }, [db, lang]);

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('pets') }} />
      <Stack.Screen name="pet/[id]" options={{ title: '' }} />
      <Stack.Screen name="pet/edit" options={{ title: t('addPet') }} />
      <Stack.Screen name="record/new" options={{ title: t('addRecord') }} />
      <Stack.Screen name="reminder/edit" options={{ title: t('addReminder') }} />
    </Stack>
  );
}
