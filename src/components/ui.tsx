import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Image, KeyboardAvoidingView, Pressable, ScrollView, type StyleProp, StyleSheet, Text, TextInput, View, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Pet } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { photoUri } from '@/lib/photos';
import { colors } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={insets.top + 56} style={styles.fill}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.screen, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.section}>
      {children}
    </Text>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'soft' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, icon, variant = 'primary', disabled, style }: ButtonProps) {
  const color = variant === 'primary' ? '#FFFFFF' : variant === 'danger' ? colors.danger : colors.primary;
  const backgroundColor =
    variant === 'primary' ? colors.primary : variant === 'danger' ? colors.dangerSoft : colors.primarySoft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 }, style]}
    >
      {icon && <Ionicons name={icon} size={20} color={color} />}
      <Text style={[styles.buttonLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

interface FieldProps {
  label: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
}

export function Field({ label, optional, error, children }: FieldProps) {
  const { t } = useI18n();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {optional && <Text style={styles.muted}> ({t('optional')})</Text>}
      </Text>
      {children}
      {error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

type TextFieldProps = Omit<FieldProps, 'children'> & ComponentProps<typeof TextInput>;

export function TextField({ label, optional, error, ...input }: TextFieldProps) {
  return (
    <Field label={label} optional={optional} error={error}>
      <TextInput
        accessibilityLabel={label}
        style={[styles.input, input.multiline && styles.multiline, error ? { borderColor: colors.danger } : null]}
        {...input}
      />
    </Field>
  );
}

interface ChoiceProps<V extends string | number> {
  label: string;
  options: { value: V; label: string }[];
  value: V | undefined;
  onChange: (value: V) => void;
}

export function Choice<V extends string | number>({ label, options, value, onChange }: ChoiceProps<V>) {
  return (
    <Field label={label}>
      <View accessibilityRole="radiogroup" style={styles.chips}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(o.value)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipLabel, selected && { color: '#FFFFFF' }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

export function Empty({ icon, title, body, children }: { icon: IconName; title: string; body?: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={36} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body && <Text style={[styles.muted, { textAlign: 'center' }]}>{body}</Text>}
      {children}
    </View>
  );
}

export function PetAvatar({ pet, size = 56 }: { pet: Pick<Pet, 'photo'>; size?: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (pet.photo) return <Image source={{ uri: photoUri(pet.photo) }} style={shape} />;
  return (
    <View style={[shape, styles.avatar]}>
      <Ionicons name="paw" size={size * 0.48} color={colors.primary} />
    </View>
  );
}

export const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  screen: { padding: 16, gap: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, gap: 8 },
  section: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 12 },
  button: {
    minHeight: 48, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  buttonLabel: { fontSize: 16, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  field: { gap: 6, marginBottom: 6 },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  input: {
    minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: colors.text, justifyContent: 'center',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  error: { color: colors.danger, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 22,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipLabel: { fontSize: 15, color: colors.text },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 48, paddingHorizontal: 16 },
  emptyIcon: {
    width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  avatar: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, fontWeight: '400', color: colors.muted },
});
