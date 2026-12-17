import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { layout, radii, spacing } from '@/theme/tokens';
import { AppText, ScreenDirectionProvider, uiStyles } from './core';
import { Icon } from './icon';
import { FieldGroup, FormField } from './form-field';
import { addFoodQuantity } from '@/services/backend-add-food';

export function FormSheet({
  title,
  onClose,
  busy,
  footer,
  children,
}: PropsWithChildren<{
  title: string;
  onClose: () => void;
  busy: boolean;
  footer?: ReactNode;
}>) {
  const { colors } = useRemyTheme();
  const rtl = useLanguage().language === 'ar';
  return (
    <Modal
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <ScreenDirectionProvider value={rtl}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}
        >
          <SafeAreaView
            accessibilityViewIsModal
            edges={['left', 'bottom', 'right']}
            style={{
              direction: rtl ? 'rtl' : 'ltr',
              maxHeight: '92%',
              width: '100%',
              maxWidth: layout.maxWidth,
              alignSelf: 'center',
              backgroundColor: colors.modalSurface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                height: 4,
                width: 42,
                marginTop: 10,
                borderRadius: 2,
                backgroundColor: colors.inputBorder,
              }}
            />
            <View style={[uiStyles.row, { paddingHorizontal: layout.sheetPadding, gap: 8 }]}>
              <AppText accessibilityRole="header" variant="heading" style={uiStyles.grow}>
                {title}
              </AppText>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                accessibilityLabel={rtl ? 'إلغاء' : 'Cancel'}
                onPress={onClose}
                style={{ minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="close" size={24} color={busy ? colors.disabledText : colors.text} />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              style={{ flexShrink: 1 }}
              contentContainerStyle={{
                gap: spacing.lg,
                paddingHorizontal: layout.sheetPadding,
                paddingTop: 8,
                paddingBottom: 16,
              }}
            >
              {children}
            </ScrollView>
            {footer && (
              <View
                style={{
                  paddingHorizontal: layout.sheetPadding,
                  paddingVertical: 12,
                  borderTopWidth: 1,
                  borderColor: colors.divider,
                  gap: 8,
                }}
              >
                {footer}
              </View>
            )}
          </SafeAreaView>
        </KeyboardAvoidingView>
      </ScreenDirectionProvider>
    </Modal>
  );
}

export function positiveAmount(value: string) {
  try {
    return addFoodQuantity(value);
  } catch {
    return null;
  }
}

export function QuantityStepper({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { colors } = useRemyTheme();
  const rtl = useLanguage().language === 'ar';
  const amount = positiveAmount(value);
  const step = (by: number) => {
    const next = Math.round(((Number(amount) || 0) + by) * 1000) / 1000;
    const locked = disabled || next <= 0 || !positiveAmount(String(next));
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={(by > 0 ? (rtl ? 'زيادة' : 'Increase') : rtl ? 'تقليل' : 'Decrease') + ' ' + label}
        accessibilityState={{ disabled: locked }}
        disabled={locked}
        onPress={() => onChange(String(next))}
        style={({ pressed }) => ({
          width: 50,
          minHeight: 50,
          borderRadius: radii.control,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: locked ? colors.disabledSurface : pressed ? colors.pressedSurface : colors.primarySoft,
        })}
      >
        <AppText variant="heading" style={{ color: locked ? colors.disabledText : colors.primary }}>
          {by > 0 ? '+' : '−'}
        </AppText>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 4 }}>
      <View style={{ direction: 'ltr', flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        {step(-1)}
        <View style={uiStyles.grow}>
          <FormField
            label={label}
            value={value}
            onChangeText={onChange}
            editable={!disabled}
            keyboardType="decimal-pad"
            inputDirection="ltr"
          />
        </View>
        {step(1)}
      </View>
      {!amount && (
        <AppText accessibilityRole="alert" variant="caption" style={{ color: colors.errorText }}>
          {rtl ? 'أدخل عددًا موجبًا بحد أقصى ثلاث منازل عشرية.' : 'Enter a positive amount with up to three decimals.'}
        </AppText>
      )}
    </View>
  );
}

export function SelectField({
  label,
  placeholder,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  placeholder: string;
  options: readonly { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { colors } = useRemyTheme();
  const selected = options.find((item) => item.id === value);
  return (
    <FieldGroup label={label}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label + ', ' + (selected?.label ?? placeholder)}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          uiStyles.row,
          {
            minHeight: layout.fieldHeight,
            paddingHorizontal: spacing.md,
            borderRadius: radii.control,
            borderWidth: 1,
            backgroundColor: disabled ? colors.disabledSurface : colors.inputSurface,
            borderColor: open ? colors.focusBorder : colors.inputBorder,
          },
        ]}
      >
        <AppText
          style={[
            uiStyles.grow,
            { color: disabled ? colors.disabledText : selected ? colors.text : colors.placeholder },
          ]}
        >
          {selected?.label ?? placeholder}
        </AppText>
        <Icon name="chevronDown" color={colors.textSubtle} size={18} />
      </Pressable>
      {open && !disabled && (
        <FormSheet busy={false} title={label} onClose={() => setOpen(false)}>
          <View accessibilityRole="radiogroup" accessibilityLabel={label}>
            {options.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: value === item.id }}
                onPress={() => {
                  onChange(item.id);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  uiStyles.row,
                  {
                    minHeight: 48,
                    padding: spacing.sm,
                    borderRadius: radii.control,
                    backgroundColor: pressed
                      ? colors.pressedSurface
                      : value === item.id
                        ? colors.primarySoft
                        : colors.modalSurface,
                  },
                ]}
              >
                <AppText style={uiStyles.grow}>{item.label}</AppText>
                {value === item.id && <Icon name="check" color={colors.primary} size={20} />}
              </Pressable>
            ))}
          </View>
        </FormSheet>
      )}
    </FieldGroup>
  );
}
