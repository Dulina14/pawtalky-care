import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { useI18n } from '@/lib/i18n';
import { toDate, toDay, toTime } from '@/lib/schedule';
import { Button, Field, styles } from './ui';

export interface DateFieldProps {
  label: string;
  /** 'YYYY-MM-DD' in date mode, 'HH:MM' in time mode, or null when unset. */
  value: string | null;
  onChange: (value: string) => void;
  mode?: 'date' | 'time';
  /** Latest selectable day. */
  max?: string;
  /** Shows a clear button when given. */
  onClear?: () => void;
}

export function DateField({ label, value, onChange, mode = 'date', max, onClear }: DateFieldProps) {
  const { t, formatDay } = useI18n();
  const [open, setOpen] = useState(false);

  const current = !value ? new Date() : mode === 'date' ? toDate(value) : toDate(toDay(new Date()), value);
  const shown = !value ? t('notSet') : mode === 'date' ? formatDay(value) : value;

  return (
    <Field label={label} optional={!!onClear}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${shown}`}
          onPress={() => setOpen(!open)}
          style={[styles.input, { flex: 1 }]}
        >
          <Text style={value ? styles.body : styles.muted}>{shown}</Text>
        </Pressable>
        {onClear && value && <Button variant="soft" label={t('clear')} onPress={onClear} />}
      </View>
      {open && (
        <DateTimePicker
          value={current}
          mode={mode}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          is24Hour
          maximumDate={max ? toDate(max, '23:59') : undefined}
          onValueChange={(_, picked) => {
            // Android shows a dialog that closes itself; the iOS spinner stays open.
            if (Platform.OS === 'android') setOpen(false);
            onChange(mode === 'date' ? toDay(picked) : toTime(picked));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </Field>
  );
}
