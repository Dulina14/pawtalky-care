// The browser build is a preview only; it cannot schedule local notifications.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Lang } from './i18n';

export const notificationsEnabled = async () => true;
export const enableNotifications = async (_lang: Lang, _openSettings = false) => true;
export const syncNotifications = async (_db: SQLiteDatabase, _lang: Lang) => {};
export const useNotificationTap = () => {};
