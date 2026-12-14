import { useState, type PropsWithChildren, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { Icon } from './icon';
import { AppText, Button, IconButton } from './core';
import { useRemyFonts } from '@/theme/fonts';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { layout, radii, spacing, typography } from '@/theme/tokens';

export function FieldGroup({
  label,
  hint,
  error,
  children,
}: PropsWithChildren<{ label: string; hint?: string; error?: string }>) {
  const { colors } = useRemyTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label">{label}</AppText>
      {children}
      {error ? (
        <AppText
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          variant="caption"
          style={{ color: colors.errorText }}
        >
          {error}
        </AppText>
      ) : (
        hint && (
          <AppText variant="caption" muted>
            {hint}
          </AppText>
        )
      )}
    </View>
  );
}
export function FormField({
  label,
  hint,
  error,
  onFocus,
  onBlur,
  picker,
  inputDirection,
  inputRef,
  ...props
}: TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  picker?: 'date' | 'time';
  inputDirection?: 'ltr' | 'rtl';
  inputRef?: Ref<TextInputInstance>;
}) {
  const { colors } = useRemyTheme();
  const fonts = useRemyFonts();
  const { language } = useLanguage();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const ar = language === 'ar';
  const [picking, setPicking] = useState(false);
  const kind = picker ?? (props.placeholder === 'YYYY-MM-DD' ? 'date' : undefined);
  const password = !!props.secureTextEntry;
  const disabled = props.editable === false;
  const direction =
    inputDirection ??
    (password ||
    kind ||
    ['numeric', 'email-address', 'url', 'phone-pad', 'decimal-pad', 'number-pad'].includes(props.keyboardType ?? '')
      ? 'ltr'
      : language === 'ar'
        ? 'rtl'
        : 'ltr');
  return (
    <FieldGroup label={label} hint={hint} error={error}>
      <View
        style={{
          flexDirection: 'row',
          direction: ar ? 'rtl' : 'ltr',
          alignItems: 'center',
          minWidth: 0,
          backgroundColor: disabled ? colors.disabledSurface : colors.inputSurface,
          borderRadius: radii.control,
          borderWidth: focused || error ? 2 : 1,
          borderColor: error ? colors.errorText : focused ? colors.focusBorder : colors.inputBorder,
        }}
      >
        <TextInput
          autoCorrect={password ? false : undefined}
          autoCapitalize={password ? 'none' : undefined}
          {...props}
          onChangeText={(value) =>
            props.onChangeText?.(
              kind || ['numeric', 'decimal-pad', 'number-pad'].includes(props.keyboardType ?? '')
                ? value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16)).replace(/٫/g, '.')
                : value,
            )
          }
          secureTextEntry={password && !shown}
          accessibilityState={{ disabled }}
          ref={inputRef}
          accessibilityLabel={props.accessibilityLabel ?? label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={colors.placeholder}
          selectionColor={colors.primary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            {
              flex: 1,
              minHeight: props.multiline ? 96 : layout.fieldHeight,
              paddingHorizontal: spacing.md,
              paddingVertical: 10,
              color: props.editable === false ? colors.disabledText : colors.text,
              fontFamily: language === 'ar' ? fonts.arabicRegular : fonts.body,
              fontSize: typography.body.fontSize,
              includeFontPadding: true,
              minWidth: 0,
              direction,
              textAlign: direction === 'rtl' ? 'right' : 'left',
              writingDirection: direction,
              textAlignVertical: props.multiline ? 'top' : 'center',
            },
            props.style,
          ]}
        />
        {kind && (
          <IconButton
            icon={kind === 'date' ? 'calendar' : 'clock'}
            label={kind === 'date' ? (ar ? 'اختر التاريخ' : 'Pick date') : ar ? 'اختر الوقت' : 'Pick time'}
            disabled={disabled}
            onPress={() => setPicking((open) => !open)}
          />
        )}
        {password && (
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            accessibilityState={{ expanded: shown, disabled }}
            accessibilityLabel={
              shown ? (ar ? 'إخفاء كلمة المرور' : 'Hide password') : ar ? 'إظهار كلمة المرور' : 'Show password'
            }
            style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => setShown((value) => !value)}
          >
            <Icon name={shown ? 'eyeOff' : 'eye'} color={disabled ? colors.disabledText : colors.primary} size={20} />
          </Pressable>
        )}
      </View>
      {kind && picking && !disabled && (
        <TemporalPicker
          kind={kind}
          value={props.value ?? ''}
          select={(value) => {
            props.onChangeText?.(value);
            setPicking(false);
          }}
        />
      )}
    </FieldGroup>
  );
}

function TemporalPicker({
  kind,
  value,
  select,
}: {
  kind: 'date' | 'time';
  value: string;
  select: (next: string) => void;
}) {
  const { language } = useLanguage();
  const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const [month, setMonth] = useState(() => {
    const d = new Date(value + 'T12:00:00');
    const base = Number.isFinite(d.getTime()) ? d : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1, 12);
  });
  const [time, setTime] = useState(/^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : '12:00');
  const pad = (n: number) => String(n).padStart(2, '0');
  const change = (i: number, delta: number) => {
    const parts = time.split(':').map(Number);
    const limit = i === 0 ? 24 : 60;
    parts[i] = (parts[i] + limit + delta) % limit;
    setTime(parts.map(pad).join(':'));
  };
  if (kind === 'time')
    return (
      <View style={{ gap: 8 }}>
        <View
          style={{ flexDirection: 'row', direction: 'ltr', alignItems: 'center', justifyContent: 'center', gap: 12 }}
        >
          {time.split(':').map((piece, i) => {
            const label = i ? (ar ? 'الدقائق' : 'Minutes') : ar ? 'الساعات' : 'Hours';
            return (
              <View key={i} style={{ alignItems: 'center', minWidth: 80 }}>
                <Button
                  variant="secondary"
                  label="+"
                  accessibilityLabel={(ar ? 'زيادة ' : 'Increase ') + label}
                  onPress={() => change(i, 1)}
                />
                <AppText variant="heading" dir="ltr">
                  {piece}
                </AppText>
                <AppText variant="caption">{label}</AppText>
                <Button
                  variant="secondary"
                  label="−"
                  accessibilityLabel={(ar ? 'تقليل ' : 'Decrease ') + label}
                  onPress={() => change(i, -1)}
                />
              </View>
            );
          })}
        </View>
        <Button label={ar ? 'اختيار الوقت' : 'Use time'} onPress={() => select(time)} />
      </View>
    );
  const year = month.getFullYear(),
    index = month.getMonth(),
    offset = (month.getDay() + 6) % 7;
  const move = (delta: number) => setMonth(new Date(year, index + delta, 1, 12));
  const days = new Date(year, index + 1, 0).getDate();
  return (
    <View style={{ gap: 4, direction: ar ? 'rtl' : 'ltr' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <IconButton icon="back" label={ar ? 'الشهر السابق' : 'Previous month'} rtl={ar} onPress={() => move(-1)} />
        <AppText variant="label" style={{ flex: 1, textAlign: 'center' }}>
          {month.toLocaleDateString(language, { month: 'long', year: 'numeric' })}
        </AppText>
        <IconButton icon="chevron" label={ar ? 'الشهر التالي' : 'Next month'} rtl={ar} onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: 7 }, (_, i) => (
          <AppText key={i} variant="caption" muted style={{ flex: 1, textAlign: 'center' }}>
            {new Date(2024, 0, i + 1).toLocaleDateString(language, { weekday: 'narrow' })}
          </AppText>
        ))}
      </View>
      {Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => (
        <View key={week} style={{ flexDirection: 'row' }}>
          {Array.from({ length: 7 }, (_, i) => {
            const n = week * 7 + i + 1 - offset;
            if (n < 1 || n > days) return <View key={i} style={{ flex: 1 }} />;
            const iso = year + '-' + pad(index + 1) + '-' + pad(n);
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={new Date(year, index, n).toLocaleDateString(language, { dateStyle: 'full' })}
                accessibilityState={{ selected: iso === value }}
                onPress={() => select(iso)}
                style={{
                  flex: 1,
                  minHeight: 48,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 14,
                  backgroundColor: iso === value ? colors.primary : 'transparent',
                }}
              >
                <AppText style={{ color: iso === value ? colors.onPrimary : colors.text }}>
                  {n.toLocaleString(language)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
