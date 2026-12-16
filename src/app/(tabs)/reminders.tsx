import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { View } from 'react-native';

import { NotificationsOff } from '@/components/NotificationsOff';
import { ReminderCard } from '@/components/ReminderCard';
import { Button, Empty, Screen, SectionTitle, styles } from '@/components/ui';
import { listPets, listReminders } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { toDay } from '@/lib/schedule';
import { useLoad } from '@/lib/useLoad';

export default function RemindersScreen() {
  const db = useSQLiteContext();
  const { t } = useI18n();
  const { data, reload } = useLoad(
    useCallback(async () => ({ hasPets: (await listPets(db)).length > 0, reminders: await listReminders(db) }), [db]),
  );
  if (!data) return <View style={styles.fill} />;

  if (!data.hasPets) {
    return (
      <Screen>
        <Empty icon="notifications" title={t('noReminders')} body={t('needPet')}>
          <Button icon="add" label={t('addPet')} onPress={() => router.push('/pet/edit')} />
        </Empty>
      </Screen>
    );
  }

  const add = <Button icon="add" label={t('addReminder')} onPress={() => router.push('/reminder/edit')} />;
  if (data.reminders.length === 0) {
    return (
      <Screen>
        <Empty icon="notifications" title={t('noReminders')} body={t('noRemindersBody')}>
          {add}
        </Empty>
      </Screen>
    );
  }

  const today = toDay(new Date());
  const groups = [
    { title: t('overdue'), items: data.reminders.filter((r) => r.due < today) },
    { title: t('today'), items: data.reminders.filter((r) => r.due === today) },
    { title: t('upcoming'), items: data.reminders.filter((r) => r.due > today) },
  ].filter((g) => g.items.length > 0);

  return (
    <Screen>
      <NotificationsOff />
      {groups.map((g) => (
        <View key={g.title} style={{ gap: 12 }}>
          <SectionTitle>{g.title}</SectionTitle>
          {g.items.map((r) => (
            <ReminderCard key={r.id} reminder={r} petName={r.pet_name} onChanged={reload} />
          ))}
        </View>
      ))}
      {add}
    </Screen>
  );
}
