import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ReminderCard } from '@/components/ReminderCard';
import { colors } from '@/components/theme';
import { Button, Card, type IconName, PetAvatar, Screen, SectionTitle, styles } from '@/components/ui';
import { confirm, showError } from '@/lib/confirm';
import { deleteRecord, getPet, type HealthRecord, listRecords, listReminders, type RecordKind } from '@/lib/db';
import { type T, useI18n } from '@/lib/i18n';
import { ageInMonths, toDay } from '@/lib/schedule';
import { useLoad } from '@/lib/useLoad';

const ICONS: Record<RecordKind, IconName> = {
  weight: 'scale',
  vaccine: 'shield-checkmark',
  medicine: 'medkit',
  vet: 'medical',
  food: 'restaurant',
};

function recordTitle(t: T, r: HealthRecord) {
  if (r.kind === 'weight') return `${t('weight')}: ${r.value} kg`;
  const type = r.reminder_kind ? t(r.reminder_kind) : t(r.kind === 'food' ? 'foodRecord' : r.kind);
  return r.title ? `${type}: ${r.title}` : type;
}

function age(t: T, dob: string) {
  const months = ageInMonths(dob, toDay(new Date()));
  const years = Math.floor(months / 12);
  const parts = [];
  if (years > 0) parts.push(t('ageYears', { n: years }));
  if (years < 3 && (months % 12 > 0 || years === 0)) parts.push(t('ageMonths', { n: months % 12 }));
  return parts.join(' ');
}

export default function PetScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const db = useSQLiteContext();
  const { t, formatDay } = useI18n();
  const { data, reload } = useLoad(
    useCallback(
      async () => ({
        pet: await getPet(db, id),
        records: await listRecords(db, id),
        reminders: (await listReminders(db)).filter((r) => r.pet_id === id),
      }),
      [db, id],
    ),
  );
  if (!data?.pet) return <View style={styles.fill} />;
  const { pet, records, reminders } = data;

  const weight = records.find((r) => r.kind === 'weight');
  const summary = [
    t(pet.species === 'other' ? 'otherSpecies' : pet.species),
    pet.breed,
    pet.sex !== 'unknown' && t(pet.sex),
    pet.dob && age(t, pet.dob),
    weight && `${weight.value} kg`,
  ].filter(Boolean);

  const removeRecord = async (r: HealthRecord) => {
    const ok = await confirm(t, {
      title: t('deleteRecordTitle'),
      body: `${recordTitle(t, r)}, ${formatDay(r.date)}. ${t('cannotUndo')}`,
      action: t('delete'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteRecord(db, r.id);
      await reload();
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: pet.name }} />
      <Card>
        <View style={styles.row}>
          <PetAvatar pet={pet} size={76} />
          <View style={styles.grow}>
            <Text style={[styles.title, { fontSize: 22 }]}>{pet.name}</Text>
            <Text style={styles.muted}>{summary.join(' · ')}</Text>
          </View>
        </View>
        {!!pet.allergies && (
          <View style={{ backgroundColor: colors.dangerSoft, borderRadius: 10, padding: 12 }}>
            <Text style={[styles.body, { color: colors.danger }]}>
              <Text style={{ fontWeight: '700' }}>{t('allergies')}: </Text>
              {pet.allergies}
            </Text>
          </View>
        )}
        {!!pet.food && (
          <Text style={styles.body}>
            <Text style={{ fontWeight: '700' }}>{t('food')}: </Text>
            {pet.food}
          </Text>
        )}
        <Button
          variant="soft"
          icon="create"
          label={t('edit')}
          onPress={() => router.push({ pathname: '/pet/edit', params: { id } })}
        />
      </Card>

      <SectionTitle>{t('reminders')}</SectionTitle>
      {reminders.map((r) => (
        <ReminderCard key={r.id} reminder={r} onChanged={reload} />
      ))}
      <Button
        icon="add"
        label={t('addReminder')}
        onPress={() => router.push({ pathname: '/reminder/edit', params: { petId: id } })}
      />

      <SectionTitle>{t('history')}</SectionTitle>
      {records.length === 0 && <Text style={styles.muted}>{t('noHistory')}</Text>}
      {records.map((r) => (
        <Card key={r.id} style={styles.row}>
          <Ionicons name={ICONS[r.kind]} size={22} color={colors.primary} />
          <View style={styles.grow}>
            <Text style={styles.title}>{recordTitle(t, r)}</Text>
            <Text style={styles.muted}>{formatDay(r.date)}</Text>
            {r.kind !== 'weight' && !!r.value && <Text style={styles.body}>{r.value}</Text>}
            {!!r.notes && <Text style={styles.body}>{r.notes}</Text>}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('delete')} hitSlop={12} onPress={() => removeRecord(r)}>
            <Ionicons name="trash-outline" size={20} color={colors.muted} />
          </Pressable>
        </Card>
      ))}
      <Button
        icon="add"
        label={t('addRecord')}
        onPress={() => router.push({ pathname: '/record/new', params: { petId: id } })}
      />
    </Screen>
  );
}
