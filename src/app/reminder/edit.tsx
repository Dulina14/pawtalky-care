import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { Button, Choice, Screen, styles, TextField } from '@/components/ui';
import { confirm, showError } from '@/lib/confirm';
import { deleteReminder, getReminder, listPets, type Pet, type Reminder, saveReminder } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { enableNotifications, syncNotifications } from '@/lib/notifications';
import { DEFAULT_REPEAT, REMINDER_KINDS, REPEATS, toDay } from '@/lib/schedule';

export default function EditReminderScreen() {
  const params = useLocalSearchParams<{ id?: string; petId?: string }>();
  const id = params.id ? Number(params.id) : undefined;
  const petId = params.petId ? Number(params.petId) : undefined;
  const db = useSQLiteContext();
  const { t, lang } = useI18n();
  const [pets, setPets] = useState<Pet[]>([]);
  const [reminder, setReminder] = useState<Omit<Reminder, 'id'> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const all = await listPets(db);
      setPets(all);
      if (id) {
        setReminder(await getReminder(db, id));
      } else if (all.length > 0) {
        setReminder({
          pet_id: petId ?? all[0].id,
          kind: 'rabies',
          title: '',
          due: toDay(new Date()),
          time: '09:00',
          repeat: DEFAULT_REPEAT.rabies,
          notes: '',
        });
      }
    })().catch(console.warn);
  }, [db, id, petId]);

  if (!reminder) return <View style={styles.fill} />;
  const set = (change: Partial<Reminder>) => setReminder({ ...reminder, ...change });

  const save = async () => {
    setSaving(true);
    try {
      await saveReminder(db, { ...reminder, title: reminder.title.trim(), notes: reminder.notes.trim() }, id);
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
      setSaving(false);
      return;
    }
    // The reminder is saved either way; the Reminders tab warns if permission was refused.
    await enableNotifications(lang).catch(console.warn);
    syncNotifications(db, lang);
    router.back();
  };

  const remove = async () => {
    const ok = await confirm(t, {
      title: t('deleteReminderTitle'),
      body: t('cannotUndo'),
      action: t('delete'),
      destructive: true,
    });
    if (!ok || !id) return;
    try {
      await deleteReminder(db, id);
      syncNotifications(db, lang);
      router.back();
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t(id ? 'editReminder' : 'addReminder') }} />
      {pets.length > 1 && (
        <Choice
          label={t('pet')}
          value={reminder.pet_id}
          onChange={(pet_id) => set({ pet_id })}
          options={pets.map((p) => ({ value: p.id, label: p.name }))}
        />
      )}
      <Choice
        label={t('reminderType')}
        value={reminder.kind}
        onChange={(kind) => set({ kind, repeat: DEFAULT_REPEAT[kind] })}
        options={REMINDER_KINDS.map((k) => ({ value: k, label: t(k) }))}
      />
      <TextField
        label={t(reminder.kind === 'medicine' ? 'medicineName' : 'details')}
        optional
        value={reminder.title}
        onChangeText={(title) => set({ title })}
        maxLength={80}
      />
      <DateField label={t('dueDate')} value={reminder.due} onChange={(due) => set({ due })} />
      <DateField label={t('time')} mode="time" value={reminder.time} onChange={(time) => set({ time })} />
      <Choice
        label={t('repeat')}
        value={reminder.repeat}
        onChange={(repeat) => set({ repeat })}
        options={REPEATS.map((r) => ({ value: r, label: t(r) }))}
      />
      <Text style={styles.muted}>{t('vetHint')}</Text>
      <TextField
        label={t('notes')}
        optional
        multiline
        value={reminder.notes}
        onChangeText={(notes) => set({ notes })}
        maxLength={1000}
      />
      <Button label={t('save')} onPress={save} disabled={saving} />
      {id && <Button variant="danger" icon="trash" label={t('delete')} onPress={remove} disabled={saving} />}
    </Screen>
  );
}
