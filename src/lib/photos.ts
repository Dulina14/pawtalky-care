import { File, Paths } from 'expo-file-system';

// Only the file name is stored: the app's document path can change after an update on iOS.

export async function keepPhoto(pickedUri: string): Promise<string> {
  const extension = /\.(\w{3,4})$/.exec(pickedUri)?.[1] ?? 'jpg';
  const name = `pet-${Date.now()}.${extension}`;
  await new File(pickedUri).copy(new File(Paths.document, name));
  return name;
}

export const photoUri = (stored: string) => new File(Paths.document, stored).uri;

export function discardPhoto(stored: string | null) {
  if (!stored) return;
  try {
    const file = new File(Paths.document, stored);
    if (file.exists) file.delete();
  } catch (e) {
    console.warn('Could not delete photo', e);
  }
}
