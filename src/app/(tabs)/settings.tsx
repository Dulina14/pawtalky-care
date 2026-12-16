import { Text } from 'react-native';

import { NotificationsOff } from '@/components/NotificationsOff';
import { Card, Choice, Screen, styles } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function SettingsScreen() {
  const { t, lang, setLang } = useI18n();
  return (
    <Screen>
      <NotificationsOff />
      <Card>
        <Choice
          label={t('language')}
          options={[
            { value: 'si', label: 'සිංහල' },
            { value: 'en', label: 'English' },
          ]}
          value={lang}
          onChange={setLang}
        />
      </Card>
      <Card>
        <Text style={styles.title}>{t('privacy')}</Text>
        <Text style={styles.body}>{t('privacyBody')}</Text>
      </Card>
      <Card>
        <Text style={styles.title}>{t('about')}</Text>
        <Text style={styles.body}>{t('disclaimer')}</Text>
      </Card>
    </Screen>
  );
}
