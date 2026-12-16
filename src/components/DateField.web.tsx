import { createElement } from 'react';

import type { DateFieldProps } from './DateField';
import { colors } from './theme';
import { Field } from './ui';

export function DateField({ label, value, onChange, mode = 'date', max, onClear }: DateFieldProps) {
  return (
    <Field label={label} optional={!!onClear}>
      {createElement('input', {
        type: mode,
        'aria-label': label,
        value: value ?? '',
        max,
        onChange: (e: { target: { value: string } }) => (e.target.value ? onChange(e.target.value) : onClear?.()),
        style: { minHeight: 48, padding: '0 14px', fontSize: 16, borderRadius: 12, border: `1px solid ${colors.border}` },
      })}
    </Field>
  );
}
