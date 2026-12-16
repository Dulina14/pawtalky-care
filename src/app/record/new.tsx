import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { DateField } from '@/components/DateField';
import { Button, Choice, Screen, TextField } from '@/components/ui';
import { showError } from '@/lib/confirm';
import { addRecord, type RecordKind } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { parseWeight, toDay } from '@/lib/schedule';
import type { Key } from '@/lib/strings';

const TITLE_LABEL: Record<Exclude<RecordKind, 'weight'>, Key> = {
  vaccine: 'vaccineName',
  medicine: 'medicineName',
  vet: 'vetReason',
  food: 'foodName',
};

export default function NewRecordScreen() {
  const petId = Number(useLocalSearchParams<{ petId: string }>().petId);
  const db = useSQLiteContext();
  const { t } = useI18n();
  const [kind, setKind] = useState<RecordKind>('weight');
  const [date, setDate] = useState(toDay(new Date()));
  const [weight, setWeight] = useState('');
  const [title, setTitle] = useState('');
  const [dosage, setDosage] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<Key>();
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const kg = parseWeight(weight);
    if (kind === 'weight' && kg === null) return setError('weightInvalid');
    if (kind !== 'weight' && !title.trim()) return setError('titleRequired');
    setSaving(true);
    try {
      await addRecord(db, {
        pet_id: petId,
        kind,
        reminder_kind: null,
        date,
        title: kind === 'weight' ? '' : title.trim(),
        value: kind === 'weight' ? String(kg) : kind === 'medicine' ? dosage.trim() : '',
        notes: notes.trim(),
      });
      router.back();
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Choice
        label={t('recordType')}
        value={kind}
        onChange={(next) => {
          setKind(next);
          setError(undefined);
        }}
        options={[
          { value: 'weight', label: t('weight') },
          { value: 'vaccine', label: t('vaccine') },
          { value: 'medicine', label: t('medicine') },
          { value: 'vet', label: t('vet') },
          { value: 'food', label: t('foodRecord') },
        ]}
      />
      {kind === 'weight' ? (
        <TextField
          label={t('weightKg')}
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={setWeight}
          maxLength={6}
          error={error && t(error)}
        />
      ) : (
        <TextField label={t(TITLE_LABEL[kind])} value={title} onChangeText={setTitle} maxLength={80} error={error && t(error)} />
      )}
      {kind === 'medicine' && (
        <TextField label={t('dosage')} optional value={dosage} onChangeText={setDosage} maxLength={80} />
      )}
      <DateField label={t('date')} value={date} max={toDay(new Date())} onChange={setDate} />
      <TextField label={t('notes')} optional multiline value={notes} onChangeText={setNotes} maxLength={1000} />
      <Button label={t('save')} onPress={save} disabled={saving} />
    </Screen>
  );
}
