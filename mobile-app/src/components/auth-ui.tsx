import { isBackendInventoryEnabled } from '@/services/inventory-feature';
import { Brand } from './brand';
import { useState, type PropsWithChildren, type Ref } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Button } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { useRemyFonts } from '@/theme/fonts';
import { useLanguage } from '@/providers/language-provider';
import { authMessages } from '@/i18n/auth';
import Svg, { Path } from 'react-native-svg';

export function AuthShell({ title, subtitle, onBack, children }: PropsWithChildren<{ title: string; subtitle: string; onBack?: () => void }>) {
  const { colors } = useRemyTheme();
  const { language } = useLanguage();
  const t = authMessages[language];
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ flexGrow: 1, width: '100%', minWidth: 0, alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, boxSizing: 'border-box' }}>
        <View style={{ width: '100%', minWidth: 0, maxWidth: 440, gap: 20, direction: language === 'ar' ? 'rtl' : 'ltr' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: onBack ? 'space-between' : 'flex-end' }}>
            {onBack && <Button label={t.back} icon="back" rtl={language === 'ar'} variant="text" onPress={onBack} />}
            <Brand kind="wordmark" height={26} />
          </View>
          <View style={{ gap: 8, paddingTop: 4, flexShrink: 0 }}>
            <AppText variant="title" accessibilityRole="header" style={{ lineHeight: 42, paddingVertical: 4, includeFontPadding: true, flexShrink: 0, textAlign: language === 'ar' ? 'right' : 'left' }}>{title}</AppText>
            <AppText muted style={{ fontSize: 15, lineHeight: 22, textAlign: language === 'ar' ? 'right' : 'left' }}>{subtitle}</AppText>
          </View>
          <View style={{ gap: 16 }}>{children}</View>
          <AppText variant="caption" muted style={{ textAlign: 'center', lineHeight: 20 }}>{isBackendInventoryEnabled() ? t.backendKitchen : t.local}</AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function AuthInput({ label, error, password = false, code = false, ltr = false, inputRef, ...props }: TextInputProps & { label: string; error?: string; password?: boolean; /** A one-time code: large digits, left to right in every language. */ code?: boolean; /** Text that always reads left to right, such as an email address. */ ltr?: boolean; inputRef?: Ref<TextInputInstance> }) {
  const { colors } = useRemyTheme();
  const fonts = useRemyFonts();
  const { language } = useLanguage();
  const t = authMessages[language];
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return <View style={{ gap: 8 }}>
    <AppText style={{ fontSize: 13, fontWeight: '600' }}>{label}</AppText>
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: focused || error ? 2 : 1,
      borderColor: error ? colors.errorText : focused ? colors.focusBorder : colors.inputBorder, backgroundColor: props.editable === false ? colors.disabledSurface : colors.inputSurface }}>
      <TextInput {...props} ref={inputRef} accessibilityLabel={label} accessibilityHint={error} autoCorrect={false}
        secureTextEntry={password && !visible} placeholderTextColor={colors.placeholder} selectionColor={colors.primary}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, includeFontPadding: true,
          fontFamily: language === 'ar' ? fonts.arabicRegular : fonts.body, color: colors.text, fontSize: 16, textAlign: language === 'ar' ? 'right' : 'left',
          direction: language === 'ar' ? 'rtl' : 'ltr', writingDirection: language === 'ar' ? 'rtl' : 'ltr',
          ...(ltr ? { direction: 'ltr', writingDirection: 'ltr', textAlign: 'left' } as const : {}),
          ...(code ? { direction: 'ltr', writingDirection: 'ltr', textAlign: 'center', fontSize: 24, letterSpacing: 8, fontVariant: ['tabular-nums'] } as const : {}) }} />
      {password && <Pressable accessibilityRole="button" accessibilityLabel={visible ? t.hidePassword : t.showPassword}
        accessibilityState={{ expanded: visible }} onPress={() => setVisible(value => !value)}
        style={{ minWidth: 52, minHeight: 48, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={visible ? 'eyeOff' : 'eye'} size={21} color={colors.primary} />
      </Pressable>}
    </View>
    {error && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: colors.errorText, fontSize: 12, lineHeight: 18 }}>{error}</AppText>}
  </View>;
}

export function AuthAction({ label, onPress, disabled = false, busy = false }: { label: string; onPress: () => void; disabled?: boolean; busy?: boolean }) {
  const { colors } = useRemyTheme();
  const inactive = disabled && !busy;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy}
    onPress={onPress} style={({ pressed }) => ({ minHeight: 54, padding: 14, borderRadius: 16, backgroundColor: inactive ? colors.disabledSurface : pressed ? colors.primaryPressed : colors.primary,
      flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' })}>
    {busy && <ActivityIndicator color={colors.onPrimary} />}<AppText style={{ color: inactive ? colors.disabledText : colors.onPrimary, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{label}</AppText>
  </Pressable>;
}
export function AuthLink({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useRemyTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={{ minHeight: 48, justifyContent: 'center', paddingVertical: 10 }}>
    <AppText style={{ fontSize: 14, fontWeight: '600', color: disabled ? colors.disabledText : colors.primary }}>{label}</AppText>
  </Pressable>;
}
export function AuthNotice({ children, success = false }: PropsWithChildren<{ success?: boolean }>) {
  const { colors } = useRemyTheme();
  return <View style={{ backgroundColor: success ? colors.successSurface : colors.errorSurface, padding: 14, borderRadius: 14 }}>
    <AppText accessibilityRole={success ? 'text' : 'alert'} accessibilityLiveRegion="polite" style={{ fontSize: 14, lineHeight: 22, color: success ? colors.successText : colors.errorText }}>{children}</AppText>
  </View>;
}
export function AuthSocial({ onGoogle, busy = false }: { onGoogle?: () => void; busy?: boolean }) {
  const { colors } = useRemyTheme();
  const { language } = useLanguage();
  const t = authMessages[language];
  const disabled = !onGoogle || busy;
  return <View style={{ gap: 10 }}>
    <Pressable disabled={disabled} accessibilityRole="button" accessibilityLabel={onGoogle ? 'Google' : 'Google. ' + t.socialUnavailable} accessibilityState={{ disabled, busy }} onPress={onGoogle}
      style={{ minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, opacity: disabled ? 0.72 : 1 }}>
      {busy ? <ActivityIndicator color={colors.text} /> : <GoogleLogo />}<AppText style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>{busy ? t.wait : 'Google'}</AppText>
    </Pressable>
    {!onGoogle && <AppText variant="caption" muted style={{ textAlign: 'center', fontSize: 11 }}>{t.socialUnavailable}</AppText>}
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /><AppText variant="caption" muted>{t.orContinue}</AppText><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /></View>
  </View>;
}

export function GoogleLogo() {
  return <Svg width={20} height={20} viewBox="0 0 18 18"><Path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.797 2.715v2.258h2.909c1.702-1.567 2.684-3.874 2.684-6.614Z"/><Path fill="#34A853" d="M9 18c2.43 0 4.468-.806 5.956-2.181l-2.91-2.258c-.806.54-1.835.859-3.046.859-2.344 0-4.328-1.585-5.037-3.714H.956v2.332A9 9 0 0 0 9 18Z"/><Path fill="#FBBC05" d="M3.963 10.706A5.41 5.41 0 0 1 3.682 9c0-.592.102-1.168.281-1.706V4.962H.956A9 9 0 0 0 0 9c0 1.452.347 2.827.956 4.038l3.007-2.332Z"/><Path fill="#EA4335" d="M9 3.58c1.321 0 2.507.454 3.441 1.346l2.581-2.581C13.464.892 11.426 0 9 0A9 9 0 0 0 .956 4.962l3.007 2.332C4.672 5.165 6.656 3.58 9 3.58Z"/></Svg>;
}

export function AuthCheckbox({ checked, onChange, error, disabled, children }: PropsWithChildren<{ checked: boolean; onChange: (checked: boolean) => void; error?: string; disabled?: boolean }>) {
  const { colors } = useRemyTheme();
  return <View style={{ gap: 6 }}><Pressable accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} disabled={disabled} onPress={() => onChange(!checked)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
    <View style={{ width: 22, height: 22, marginTop: 1, borderRadius: 6, borderWidth: 1.5, borderColor: error ? colors.errorText : checked ? colors.primary : colors.inputBorder, alignItems: 'center', justifyContent: 'center', backgroundColor: checked ? colors.primary : colors.inputSurface }}>{checked && <Icon name="check" size={15} color={colors.onPrimary} strokeWidth={2.5} />}</View>
    <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
  </Pressable>{error && <AppText accessibilityRole="alert" style={{ color: colors.errorText, fontSize: 12 }}>{error}</AppText>}</View>;
}

/** One password requirement: a check when met, an open ring when not. Icons, not text glyphs, so every platform draws the same mark. */
export function PasswordRule({ label, valid }: { label: string; valid: boolean }) {
  const { colors } = useRemyTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
    {valid
      ? <Icon name="check" size={12} color={colors.successText} strokeWidth={2.4} />
      : <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: colors.textSecondary }} />}
    <AppText style={{ fontSize: 11, lineHeight: 16, color: valid ? colors.successText : colors.textSecondary }}>{label}</AppText>
  </View>;
}
