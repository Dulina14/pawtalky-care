import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/components/theme';
import { useI18n } from '@/lib/i18n';

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        // Sinhala vowel signs sit below the line and are clipped at the default height.
        tabBarStyle: { height: 64 + insets.bottom },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 20 },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('pets'), tabBarIcon: ({ focused, size }) => <Ionicons name="paw" color={focused ? colors.primary : colors.muted} size={size} /> }}
      />
      <Tabs.Screen
        name="reminders"
        options={{
          title: t('reminders'),
          tabBarIcon: ({ focused, size }) => <Ionicons name="notifications" color={focused ? colors.primary : colors.muted} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('settings'),
          tabBarIcon: ({ focused, size }) => <Ionicons name="settings" color={focused ? colors.primary : colors.muted} size={size} />,
        }}
      />
    </Tabs>
  );
}
