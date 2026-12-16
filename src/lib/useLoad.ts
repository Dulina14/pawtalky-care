import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { showError } from './confirm';
import { useI18n } from './i18n';

/** Loads data each time the screen gains focus. `load` must be wrapped in useCallback. */
export function useLoad<D>(load: () => Promise<D>) {
  const { t } = useI18n();
  const [data, setData] = useState<D>();

  const reload = useCallback(async () => {
    try {
      setData(await load());
    } catch (e) {
      console.warn(e);
      showError(t('loadFailed'));
    }
  }, [load, t]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, reload };
}
