import type { SQLiteDatabase } from 'expo-sqlite';

import { isVaccine, nextDue, type ReminderKind, type Repeat } from './schedule';

export type Species = 'dog' | 'cat' | 'other';
export type Sex = 'male' | 'female' | 'unknown';
export type RecordKind = 'weight' | 'vaccine' | 'medicine' | 'vet' | 'food';

export interface Pet {
  id: number;
  name: string;
  species: Species;
  breed: string;
  sex: Sex;
  dob: string | null;
  food: string;
  allergies: string;
  photo: string | null;
}

export interface HealthRecord {
  id: number;
  pet_id: number;
  kind: RecordKind;
  /** Set when the record was created by completing a reminder. */
  reminder_kind: ReminderKind | null;
  date: string;
  title: string;
  /** Kilograms for a weight, dosage for a medicine. */
  value: string;
  notes: string;
}

export interface Reminder {
  id: number;
  pet_id: number;
  kind: ReminderKind;
  title: string;
  due: string;
  time: string;
  repeat: Repeat;
  notes: string;
}

export interface ReminderWithPet extends Reminder {
  pet_name: string;
}

const VERSION = 1;

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= VERSION) return;
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      breed TEXT NOT NULL DEFAULT '',
      sex TEXT NOT NULL DEFAULT 'unknown',
      dob TEXT,
      food TEXT NOT NULL DEFAULT '',
      allergies TEXT NOT NULL DEFAULT '',
      photo TEXT
    );
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      reminder_kind TEXT,
      date TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      value TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS records_by_pet ON records(pet_id, date);
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      due TEXT NOT NULL,
      time TEXT NOT NULL DEFAULT '09:00',
      repeat TEXT NOT NULL DEFAULT 'none',
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    PRAGMA user_version = ${VERSION};
  `);
}

// Pets

export const listPets = (db: SQLiteDatabase) =>
  db.getAllAsync<Pet>('SELECT * FROM pets ORDER BY name COLLATE NOCASE');

export const getPet = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Pet>('SELECT * FROM pets WHERE id = ?', id);

export async function savePet(db: SQLiteDatabase, pet: Omit<Pet, 'id'>, id?: number): Promise<number> {
  const values = [pet.name, pet.species, pet.breed, pet.sex, pet.dob, pet.food, pet.allergies, pet.photo];
  if (id) {
    await db.runAsync(
      'UPDATE pets SET name=?, species=?, breed=?, sex=?, dob=?, food=?, allergies=?, photo=? WHERE id=?',
      [...values, id],
    );
    return id;
  }
  const result = await db.runAsync(
    'INSERT INTO pets (name, species, breed, sex, dob, food, allergies, photo) VALUES (?,?,?,?,?,?,?,?)',
    values,
  );
  return result.lastInsertRowId;
}

/** Records and reminders go with the pet (ON DELETE CASCADE). */
export const deletePet = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM pets WHERE id = ?', id);

// Health records

export const listRecords = (db: SQLiteDatabase, petId: number) =>
  db.getAllAsync<HealthRecord>('SELECT * FROM records WHERE pet_id = ? ORDER BY date DESC, id DESC', petId);

export const addRecord = (db: SQLiteDatabase, r: Omit<HealthRecord, 'id'>) =>
  db.runAsync(
    'INSERT INTO records (pet_id, kind, reminder_kind, date, title, value, notes) VALUES (?,?,?,?,?,?,?)',
    [r.pet_id, r.kind, r.reminder_kind, r.date, r.title, r.value, r.notes],
  );

export const deleteRecord = (db: SQLiteDatabase, id: number) => db.runAsync('DELETE FROM records WHERE id = ?', id);

// Reminders

export const listReminders = (db: SQLiteDatabase) =>
  db.getAllAsync<ReminderWithPet>(
    `SELECT reminders.*, pets.name AS pet_name FROM reminders
     JOIN pets ON pets.id = reminders.pet_id ORDER BY due, time`,
  );

export const getReminder = (db: SQLiteDatabase, id: number) =>
  db.getFirstAsync<Reminder>('SELECT * FROM reminders WHERE id = ?', id);

export async function saveReminder(db: SQLiteDatabase, r: Omit<Reminder, 'id'>, id?: number) {
  const values = [r.pet_id, r.kind, r.title, r.due, r.time, r.repeat, r.notes];
  if (id) {
    await db.runAsync('UPDATE reminders SET pet_id=?, kind=?, title=?, due=?, time=?, repeat=?, notes=? WHERE id=?', [
      ...values,
      id,
    ]);
  } else {
    await db.runAsync(
      'INSERT INTO reminders (pet_id, kind, title, due, time, repeat, notes) VALUES (?,?,?,?,?,?,?)',
      values,
    );
  }
}

export const deleteReminder = (db: SQLiteDatabase, id: number) =>
  db.runAsync('DELETE FROM reminders WHERE id = ?', id);

/** Logs the reminder in the health history, then moves it to its next date or removes it. */
export async function completeReminder(db: SQLiteDatabase, r: Reminder, doneOn: string) {
  const next = nextDue(r.due, r.repeat, doneOn);
  await db.withTransactionAsync(async () => {
    await addRecord(db, {
      pet_id: r.pet_id,
      kind: isVaccine(r.kind) ? 'vaccine' : r.kind === 'other' ? 'vet' : 'medicine',
      reminder_kind: r.kind,
      date: doneOn,
      title: r.title,
      value: '',
      notes: r.notes,
    });
    if (next) await db.runAsync('UPDATE reminders SET due = ? WHERE id = ?', [next, r.id]);
    else await deleteReminder(db, r.id);
  });
}

// Settings

export async function getSetting(db: SQLiteDatabase, key: string) {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export const setSetting = (db: SQLiteDatabase, key: string, value: string) =>
  db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
