import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addMonths, ageInMonths, daysBetween, MAX_PENDING, nextDue, parseWeight, planNotifications, toDay,
} from '../src/lib/schedule.ts';

test('month arithmetic clamps to the end of shorter months', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2028-02-29', 12), '2029-02-28');
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28');
  assert.equal(addMonths('2026-12-16', 12), '2027-12-16');
});

test('next due counts from the day it was done', () => {
  assert.equal(nextDue('2026-01-10', 'yearly', '2026-03-05'), '2027-03-05');
  assert.equal(nextDue('2026-01-10', 'none', '2026-01-10'), null);
  assert.equal(nextDue('2026-01-10', 'daily', '2026-01-14'), '2026-01-15');
  assert.equal(nextDue('2026-01-11', 'daily', '2026-01-10'), '2026-01-12');
});

test('a vaccine notifies a week before, a day before, on the day, and when overdue', () => {
  const now = new Date(2026, 0, 1, 12, 0);
  const plan = planNotifications([{ id: 1, kind: 'rabies', due: '2026-01-20', time: '09:00', repeat: 'yearly' }], now);
  assert.deepEqual(plan.map((p) => [toDay(p.at), p.daysLeft]), [
    ['2026-01-13', 7], ['2026-01-19', 1], ['2026-01-20', 0], ['2026-01-21', -1], ['2026-01-27', -7],
  ]);
  assert.equal(plan[0].at.getHours(), 9);
});

test('past times are never scheduled', () => {
  const now = new Date(2026, 0, 20, 9, 0);
  const plan = planNotifications([{ id: 1, kind: 'other', due: '2026-01-20', time: '09:00', repeat: 'none' }], now);
  assert.deepEqual(plan.map((p) => toDay(p.at)), ['2026-01-21']);
});

test('a missed daily medicine keeps notifying', () => {
  const now = new Date(2026, 0, 20, 10, 0);
  const plan = planNotifications([{ id: 1, kind: 'medicine', due: '2026-01-02', time: '09:00', repeat: 'daily' }], now);
  assert.equal(plan.length, 6);
  assert.equal(toDay(plan[0].at), '2026-01-21');
});

test('pending notifications stay under the iOS limit and keep the soonest', () => {
  const now = new Date(2026, 0, 1);
  const many = Array.from({ length: 20 }, (_, i) => ({
    id: i, kind: 'medicine' as const, due: '2026-01-01', time: '09:00', repeat: 'daily' as const,
  }));
  const plan = planNotifications(many, now);
  assert.equal(plan.length, MAX_PENDING);
  assert.equal(toDay(plan[19].at), '2026-01-01');
});

test('weight input', () => {
  assert.equal(parseWeight('12,5'), 12.5);
  assert.equal(parseWeight(' 8 '), 8);
  for (const bad of ['', '0', '-3', 'abc', '1.2.3', '900']) assert.equal(parseWeight(bad), null);
});

test('age and day distance', () => {
  assert.equal(ageInMonths('2025-12-17', '2026-12-16'), 11);
  assert.equal(ageInMonths('2025-12-16', '2026-12-16'), 12);
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
});
