import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DueBadge, reminderName } from '@/components/ReminderCard';
import { Button, Card, Empty, PetAvatar, Screen, styles } from '@/components/ui';
import { listPets, listReminders } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { useLoad } from '@/lib/useLoad';

export default function PetsScreen() {
  const db = useSQLiteContext();
  const { t, lang, setLang } = useI18n();
  const { data } = useLoad(
    useCallback(async () => ({ pets: await listPets(db), reminders: await listReminders(db) }), [db]),
  );
  if (!data) return <View style={styles.fill} />;

  const addPet = <Button icon="add" label={t('addPet')} onPress={() => router.push('/pet/edit')} />;

  if (data.pets.length === 0) {
    return (
      <Screen>
        <Empty icon="paw" title={t('noPetsTitle')} body={t('noPetsBody')}>
          {addPet}
          <Button
            variant="soft"
            icon="language"
            label={lang === 'si' ? 'English' : 'සිංහල'}
            onPress={() => setLang(lang === 'si' ? 'en' : 'si')}
          />
        </Empty>
      </Screen>
    );
  }

  return (
    <Screen>
      {data.pets.map((pet) => {
        // Reminders are sorted by due date, so the first match is the next one.
        const next = data.reminders.find((r) => r.pet_id === pet.id);
        return (
          <Pressable
            key={pet.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/pet/[id]', params: { id: pet.id } })}
          >
            <Card style={styles.row}>
              <PetAvatar pet={pet} />
              <View style={styles.grow}>
                <Text style={styles.title}>{pet.name}</Text>
                <Text style={styles.muted}>{next ? reminderName(t, next) : t('nothingDue')}</Text>
              </View>
              {next && <DueBadge due={next.due} />}
            </Card>
          </Pressable>
        );
      })}
      {addPet}
    </Screen>
  );
}
