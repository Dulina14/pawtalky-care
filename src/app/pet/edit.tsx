import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { DateField } from '@/components/DateField';
import { Button, Choice, PetAvatar, Screen, styles, TextField } from '@/components/ui';
import { confirm, showError } from '@/lib/confirm';
import { deletePet, getPet, type Pet, savePet } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { syncNotifications } from '@/lib/notifications';
import { discardPhoto, keepPhoto } from '@/lib/photos';
import { toDay } from '@/lib/schedule';

const BLANK: Omit<Pet, 'id'> = {
  name: '', species: 'dog', breed: '', sex: 'unknown', dob: null, food: '', allergies: '', photo: null,
};

export default function EditPetScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : undefined;
  const db = useSQLiteContext();
  const { t, lang } = useI18n();
  const [pet, setPet] = useState(id ? null : BLANK);
  const [picked, setPicked] = useState<string | null>(null);
  const [nameError, setNameError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) getPet(db, id).then(setPet, console.warn);
  }, [db, id]);

  if (!pet) return <View style={styles.fill} />;
  const set = (change: Partial<Pet>) => setPet({ ...pet, ...change });

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6,
      });
      if (!result.canceled) setPicked(result.assets[0].uri);
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
    }
  };

  const save = async () => {
    const name = pet.name.trim();
    setNameError(!name);
    if (!name) return;
    setSaving(true);
    try {
      const photo = picked ? await keepPhoto(picked) : pet.photo;
      const savedId = await savePet(
        db,
        { ...pet, name, breed: pet.breed.trim(), food: pet.food.trim(), allergies: pet.allergies.trim(), photo },
        id,
      );
      if (picked) discardPhoto(pet.photo);
      if (id) {
        syncNotifications(db, lang); // Notifications carry the pet's name.
        router.back();
      } else {
        router.replace({ pathname: '/pet/[id]', params: { id: savedId } });
      }
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm(t, {
      title: t('deletePetTitle', { name: pet.name }),
      body: t('deletePetBody'),
      action: t('delete'),
      destructive: true,
    });
    if (!ok || !id) return;
    try {
      await deletePet(db, id);
      discardPhoto(pet.photo);
      syncNotifications(db, lang);
      router.dismissAll();
    } catch (e) {
      console.warn(e);
      showError(t('saveFailed'));
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t(id ? 'editPet' : 'addPet') }} />
      <View style={{ alignItems: 'center', gap: 12 }}>
        {picked ? (
          <Image source={{ uri: picked }} style={{ width: 104, height: 104, borderRadius: 52 }} />
        ) : (
          <PetAvatar pet={pet} size={104} />
        )}
        <Button variant="soft" icon="image" label={t(picked || pet.photo ? 'changePhoto' : 'addPhoto')} onPress={pickPhoto} />
      </View>
      <TextField
        label={t('name')}
        value={pet.name}
        onChangeText={(name) => set({ name })}
        maxLength={40}
        error={nameError ? t('nameRequired') : undefined}
      />
      <Choice
        label={t('species')}
        value={pet.species}
        onChange={(species) => set({ species })}
        options={[
          { value: 'dog', label: t('dog') },
          { value: 'cat', label: t('cat') },
          { value: 'other', label: t('otherSpecies') },
        ]}
      />
      <Choice
        label={t('sex')}
        value={pet.sex}
        onChange={(sex) => set({ sex })}
        options={[
          { value: 'male', label: t('male') },
          { value: 'female', label: t('female') },
          { value: 'unknown', label: t('unknown') },
        ]}
      />
      <TextField label={t('breed')} optional value={pet.breed} onChangeText={(breed) => set({ breed })} maxLength={60} />
      <DateField
        label={t('dob')}
        value={pet.dob}
        max={toDay(new Date())}
        onChange={(dob) => set({ dob })}
        onClear={() => set({ dob: null })}
      />
      <TextField label={t('food')} optional value={pet.food} onChangeText={(food) => set({ food })} maxLength={200} />
      <TextField
        label={t('allergies')}
        optional
        value={pet.allergies}
        onChangeText={(allergies) => set({ allergies })}
        maxLength={300}
      />
      <Button label={t('save')} onPress={save} disabled={saving} />
      {id && <Button variant="danger" icon="trash" label={t('delete')} onPress={remove} disabled={saving} />}
    </Screen>
  );
}
