import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Text } from 'react-native';

import { useI18n } from '@/lib/i18n';
import { enableNotifications, notificationsEnabled } from '@/lib/notifications';
import { colors } from './theme';
import { Button, Card, styles } from './ui';

/** Warns when the OS is blocking notifications; renders nothing otherwise. */
export function NotificationsOff() {
  const { t, lang } = useI18n();
  const [off, setOff] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const check = () => notificationsEnabled().then((on) => setOff(!on), console.warn);
      check();
      // The user may come back from system settings.
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') check();
      });
      return () => subscription.remove();
    }, []),
  );

  if (!off) return null;
  return (
    <Card style={{ backgroundColor: colors.amberSoft }}>
      <Text style={styles.title}>{t('notifOffTitle')}</Text>
      <Text style={styles.body}>{t('notifOffBody')}</Text>
      <Button
        label={t('turnOn')}
        onPress={() => enableNotifications(lang, true).then((on) => setOff(!on), console.warn)}
      />
    </Card>
  );
}
