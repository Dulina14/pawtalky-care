import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';

import { listReminders } from './db';
import { type Lang, translate } from './i18n';
import { planNotifications } from './schedule';

const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ensureChannel(lang: Lang) {
  if (Platform.OS !== 'android') return;
  // Android 13+ shows the permission prompt only once a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: translate(lang)('notifChannel'),
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function notificationsEnabled(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Asks for permission, or opens system settings when the OS will not ask again. */
export async function enableNotifications(lang: Lang, openSettings = false): Promise<boolean> {
  await ensureChannel(lang);
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.canAskAgain) return (await Notifications.requestPermissionsAsync()).granted;
  if (openSettings) await Linking.openSettings();
  return false;
}

async function rebuild(db: SQLiteDatabase, lang: Lang) {
  const t = translate(lang);
  await ensureChannel(lang);
  const reminders = await listReminders(db);
  const byId = new Map(reminders.map((r) => [r.id, r]));
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const p of planNotifications(reminders, new Date())) {
    const r = byId.get(p.reminderId)!;
    const what = r.title ? `${t(r.kind)} (${r.title})` : t(r.kind);
    const body =
      p.daysLeft === 0
        ? t('notifToday', { what })
        : p.daysLeft === 1
          ? t('notifTomorrow', { what })
          : p.daysLeft > 1
            ? t('notifSoon', { n: p.daysLeft, what })
            : t('notifLate', { what });
    await Notifications.scheduleNotificationAsync({
      content: { title: r.pet_name, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL },
    });
  }
}

let queue: Promise<void> = Promise.resolve();

/**
 * Replaces all pending notifications with the ones the database calls for.
 * Runs are queued: two overlapping rebuilds would leave duplicates.
 */
export function syncNotifications(db: SQLiteDatabase, lang: Lang): Promise<void> {
  queue = queue.then(() => rebuild(db, lang)).catch((e) => console.warn('Could not schedule notifications', e));
  return queue;
}

/** Opens the reminders tab when a notification is tapped, including from a cold start. */
export function useNotificationTap() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (response) router.navigate('/reminders');
  }, [response]);
}
