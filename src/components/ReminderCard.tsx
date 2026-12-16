import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';

import { confirm, showError } from '@/lib/confirm';
import { completeReminder, type Reminder } from '@/lib/db';
import { type T, useI18n } from '@/lib/i18n';
import { syncNotifications } from '@/lib/notifications';
import { daysBetween, isVaccine, nextDue, toDay } from '@/lib/schedule';
import { colors } from './theme';
import { Button, Card, styles } from './ui';

export const reminderName = (t: T, r: Pick<Reminder, 'kind' | 'title'>) =>
  r.title ? `${t(r.kind)}: ${r.title}` : t(r.kind);

export function DueBadge({ due }: { due: string }) {
  const { t } = useI18n();
  const days = daysBetween(toDay(new Date()), due);
  const label =
    days === 0
      ? t('today')
      : days === 1
        ? t('tomorrow')
        : days > 1
          ? t('inDays', { n: days })
          : days === -1
            ? t('dayLate')
            : t('daysLate', { n: -days });
  const [color, backgroundColor] =
    days < 0
      ? [colors.danger, colors.dangerSoft]
      : days <= 7
        ? [colors.amber, colors.amberSoft]
        : [colors.primary, colors.primarySoft];
  return (
    <Text style={{ color, backgroundColor, fontSize: 13, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' }}>
      {label}
    </Text>
  );
}

export function ReminderCard({ reminder, petName, onChanged }: { reminder: Reminder; petName?: string; onChanged: () => void }) {
  const db = useSQLiteContext();
  const { t, lang, formatDay } = useI18n();
  const busy = useRef(false);

  const markDone = async () => {
    // A double tap must not log the same dose twice.
    if (busy.current) return;
    busy.current = true;
    try {
      const today = toDay(new Date());
      const next = nextDue(reminder.due, reminder.repeat, today);
      const ok = await confirm(t, {
        title: t('markDoneTitle'),
        body: next ? t('markDoneNext', { date: formatDay(next) }) : t('markDoneOnce'),
        action: t('done'),
      });
      if (!ok) return;
      await completeReminder(db, reminder, today);
      syncNotifications(db, lang);
      onChanged();
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
    } finally {
      busy.current = false;
    }
  };

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('edit')}
        onPress={() => router.push({ pathname: '/reminder/edit', params: { id: reminder.id } })}
        style={styles.row}
      >
        <Ionicons
          name={isVaccine(reminder.kind) ? 'shield-checkmark' : reminder.kind === 'other' ? 'notifications' : 'medkit'}
          size={24}
          color={colors.primary}
        />
        <View style={styles.grow}>
          <Text style={styles.title}>{reminderName(t, reminder)}</Text>
          <Text style={styles.muted}>
            {petName ? `${petName} · ` : ''}
            {formatDay(reminder.due)}, {reminder.time}
          </Text>
          {reminder.repeat !== 'none' && <Text style={styles.muted}>{t(reminder.repeat)}</Text>}
        </View>
        <DueBadge due={reminder.due} />
      </Pressable>
      <Button variant="soft" icon="checkmark" label={t('done')} onPress={markDone} />
    </Card>
  );
}
