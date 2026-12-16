// Pure date and reminder logic. No React Native imports, so it runs under `npm test`.
// Dates are local calendar days stored as 'YYYY-MM-DD'; times are 'HH:MM'.

export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export const REPEATS: Repeat[] = ['none', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'];

export type ReminderKind = 'rabies' | 'dhl' | 'parvo' | 'deworming' | 'medicine' | 'other';
export const REMINDER_KINDS: ReminderKind[] = ['rabies', 'dhl', 'parvo', 'deworming', 'medicine', 'other'];

export const DEFAULT_REPEAT: Record<ReminderKind, Repeat> = {
  rabies: 'yearly',
  dhl: 'yearly',
  parvo: 'yearly',
  deworming: 'quarterly',
  medicine: 'daily',
  other: 'none',
};

export const isVaccine = (kind: ReminderKind) => kind === 'rabies' || kind === 'dhl' || kind === 'parvo';

const pad = (n: number) => String(n).padStart(2, '0');

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function toDate(day: string, time = '00:00'): Date {
  const [y, m, d] = day.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

export function addDays(day: string, n: number): string {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

/** Adds calendar months; 31 Jan + 1 month is the last day of February. */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const lastDay = new Date(y, m - 1 + n + 1, 0).getDate();
  return toDay(new Date(y, m - 1 + n, Math.min(d, lastDay)));
}

export function daysBetween(from: string, to: string): number {
  // Rounded because a day can be 23 or 25 hours long where clocks change.
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

/** Next due day once a reminder is done, or null if it does not repeat. */
export function nextDue(due: string, repeat: Repeat, doneOn: string): string | null {
  switch (repeat) {
    case 'none':
      return null;
    case 'daily':
      // Marking tomorrow's dose done early must still move it forward.
      return addDays(due > doneOn ? due : doneOn, 1);
    case 'weekly':
      return addDays(doneOn, 7);
    case 'monthly':
      return addMonths(doneOn, 1);
    case 'quarterly':
      return addMonths(doneOn, 3);
    case 'yearly':
      return addMonths(doneOn, 12);
  }
}

export interface Schedulable {
  id: number;
  kind: ReminderKind;
  due: string;
  time: string;
  repeat: Repeat;
}

export interface PlannedNotification {
  reminderId: number;
  at: Date;
  /** Days until due when it fires: 0 on the day, negative when overdue. */
  daysLeft: number;
}

// iOS keeps only 64 pending notifications per app.
export const MAX_PENDING = 60;

/** Every notification that should be pending at `now`, soonest first. */
export function planNotifications(reminders: Schedulable[], now: Date): PlannedNotification[] {
  const today = toDay(now);
  const planned: PlannedNotification[] = [];

  for (const r of reminders) {
    if (r.repeat === 'daily') {
      // Cover a week ahead so doses keep notifying even if the app is not opened.
      const start = r.due > today ? r.due : today;
      for (let i = 0; i < 7; i++) {
        planned.push({ reminderId: r.id, at: toDate(addDays(start, i), r.time), daysLeft: 0 });
      }
      continue;
    }
    const offsets = isVaccine(r.kind) ? [-7, -1, 0, 1, 7] : [-1, 0, 1];
    for (const offset of offsets) {
      planned.push({ reminderId: r.id, at: toDate(addDays(r.due, offset), r.time), daysLeft: offset === 0 ? 0 : -offset });
    }
  }

  return planned
    .filter((p) => p.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_PENDING);
}

/** Accepts "12.5" and "12,5". Returns null when it is not a plausible pet weight in kg. */
export function parseWeight(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const kg = Number(clean);
  return kg > 0 && kg <= 150 ? kg : null;
}

export function ageInMonths(dob: string, today: string): number {
  const [y1, m1, d1] = dob.split('-').map(Number);
  const [y2, m2, d2] = today.split('-').map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}
