import { Alert, Platform } from 'react-native';

import type { T } from './i18n';

interface Options {
  title: string;
  body: string;
  action: string;
  destructive?: boolean;
}

export function confirm(t: T, { title, body, action, destructive }: Options): Promise<boolean> {
  // Alert does nothing in react-native-web.
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${body}`));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      body,
      [
        { text: t('cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: action, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export function showError(message: string) {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(message);
}
