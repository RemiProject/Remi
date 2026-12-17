import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Switch,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Card } from '@/components/ui/core';
import { SelectField } from '@/components/ui/form-sheet';
import { FormField } from '@/components/ui/form-field';
import { HelpLayout } from '@/components/help/help-ui';
import { Icon } from '@/components/ui/icon';
import { APP_VERSION } from '@/data/app-version';
import { supportCategories } from '@/i18n/help';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import { intakeRequest, newIntakeId } from '@/services/intake-api';
import { intakeError } from './intake-shell';
import { photoStorage } from '@/services/photo-storage';
import { uploadKitchenImage } from '@/services/intake-media';
import { feedback } from '@/services/feedback';
import { useKitchenIdentity } from './connected-ui';
type Kind = 'support' | 'problem' | 'idea';
export default function SupportFormScreen() {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} enabled={Platform.OS === 'android'} behavior="height">
      <SupportForm key={useKitchenIdentity()} />
    </KeyboardAvoidingView>
  );
}
function SupportForm() {
  const scroll = useRef<ScrollViewInstance>(null);
  // Android edge-to-edge windows can leave the last multiline field behind the IME.
  // React Native measures the input inside the safe area but the keyboard in screen coordinates.
  const { top } = useSafeAreaInsets();
  const revealInput = useCallback(() => {
    if (Platform.OS !== 'android' || !Keyboard.isVisible()) return;
    requestAnimationFrame(() => {
      const input = TextInput.State.currentlyFocusedInput();
      if (input && Keyboard.isVisible()) scroll.current?.scrollResponderScrollNativeHandleToKeyboard(input, top + spacing.xl, true);
    });
  }, [top]);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const subscription = Keyboard.addListener('keyboardDidShow', revealInput);
      return () => subscription.remove();
    }, [revealInput]),
  );
  const raw = useLocalSearchParams<{ kind?: string }>().kind;
  const kind: Kind = raw === 'problem' || raw === 'idea' ? raw : 'support';
  const { language } = useLanguage();
  const ar = language === 'ar';
  const { colors } = useRemyTheme();
  const t = (en: string, a: string) => (ar ? a : en);
  const copy = {
    support: {
      title: t('Contact support', 'التواصل مع الدعم'),
      intro: t(
        'Tell us what you need help with. You can track replies in My support requests.',
        'أخبرنا بما تحتاج إلى مساعدة فيه. يمكنك متابعة الردود في طلبات الدعم.',
      ),
      action: t('Submit request', 'إرسال الطلب'),
    },
    problem: {
      title: t('Report a problem', 'الإبلاغ عن مشكلة'),
      intro: t("Something isn't working? Tell us what happened.", 'هل هناك شيء لا يعمل؟ أخبرنا بما حدث.'),
      action: t('Submit report', 'إرسال البلاغ'),
    },
    idea: {
      title: t('Suggest an idea', 'اقترح فكرة'),
      intro: t("Help us make Remy better. We'd love to hear your idea.", 'ساعدنا على تحسين Remy. يسعدنا سماع فكرتك.'),
      action: t('Submit idea', 'إرسال الفكرة'),
    },
  }[kind];
  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [steps, setSteps] = useState('');
  const [diagnostics, setDiagnostics] = useState(false);
  const [attachment, setAttachment] = useState<string>();
  const [preview, setPreview] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const [requestId] = useState(newIntakeId);
  const uploaded = useRef<{ ref: string; id: string } | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const choose = async () => {
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        allowsMultipleSelection: false,
      });
      if (result.canceled || !result.assets[0]?.uri) return;
      const ref = await photoStorage.save(result.assets[0].uri);
      setAttachment(ref);
      setPreview((await photoStorage.resolve(ref)) ?? undefined);
    } catch {
      setError(
        t(
          'Choose a JPEG, PNG, WebP or HEIC image smaller than 10 MB.',
          'اختر صورة JPEG أو PNG أو WebP أو HEIC أصغر من 10 ميجابايت.',
        ),
      );
    }
  };
  const submit = async () => {
    if (busy || !subject.trim() || !message.trim()) return;
    setBusy(true);
    setError('');
    try {
      let attachmentImageId: string | undefined;
      if (attachment) {
        if (uploaded.current?.ref !== attachment) {
          // Check that the server supports private tickets before transferring an image.
          await intakeRequest('query SupportAvailable { mySupportRequests { id } }');
          if (!active.current) return;
          const image = await uploadKitchenImage(attachment, 'SUPPORT');
          if (!active.current) return;
          uploaded.current = { ref: attachment, id: image.id };
        }
        attachmentImageId = uploaded.current.id;
      }
      const result = await intakeRequest<{ submitSupportRequest: { reference: string } }>(
        'mutation($input: SubmitSupportRequestInput!) { submitSupportRequest(input:$input) { reference } }',
        {
          input: {
            id: requestId,
            kind: kind === 'problem' ? 'PROBLEM' : kind === 'idea' ? 'IDEA' : 'SUPPORT',
            category: category || undefined,
            subject: subject.trim(),
            message: message.trim(),
            reproductionSteps: kind === 'problem' && steps.trim() ? steps.trim() : undefined,
            diagnostics: kind === 'problem' && diagnostics ? `app=${APP_VERSION}; platform=${Platform.OS}` : undefined,
            attachmentImageId,
          },
        },
      );
      feedback.success();
      setReference(result.submitSupportRequest.reference);
    } catch (cause) {
      feedback.error();
      setError(intakeError(cause, language));
    } finally {
      setBusy(false);
    }
  };
  return (
    <HelpLayout title={copy.title} scrollRef={scroll}>
      {reference ? (
        <Card style={{ alignItems: 'center', gap: spacing.md }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.successSurface,
            }}
          >
            <Icon name="check" color={colors.successText} />
          </View>
          <AppText style={{ fontSize: 18, fontWeight: '600' }}>
            {kind === 'idea' ? t('Idea submitted', 'تم إرسال الفكرة') : t('Request submitted', 'تم إرسال الطلب')}
          </AppText>
          <AppText muted style={{ textAlign: 'center' }}>
            {t('Your request has been saved.', 'تم حفظ طلبك.')}
          </AppText>
          <AppText variant="caption" muted>
            {t('Reference', 'المرجع')}
          </AppText>
          <AppText dir="ltr" style={{ fontWeight: '600' }}>
            {reference}
          </AppText>
          <Button
            label={t('View request', 'عرض الطلب')}
            onPress={() => router.replace({ pathname: '/support-requests', params: { id: requestId } })}
          />
          <Button variant="text" label={t('Done', 'تم')} onPress={() => router.dismissTo('/contact')} />
        </Card>
      ) : (
        <>
          <View style={{ gap: spacing.xs }}>
            <AppText style={{ fontSize: 17, fontWeight: '600' }}>{copy.intro}</AppText>
            {kind === 'support' && (
              <AppText variant="caption" muted>
                {t('Signed in as your Remy account.', 'سيُرسل الطلب من حساب Remy المسجل.')}
              </AppText>
            )}
          </View>
          <SelectField
            label={kind === 'idea' ? t('Category (optional)', 'الفئة (اختياري)') : t('Category', 'الفئة')}
            placeholder={t('Select a category', 'اختر فئة')}
            options={supportCategories[language]}
            value={category}
            disabled={busy}
            onChange={setCategory}
          />
          <FormField
            onFocus={revealInput}
            label={
              kind === 'problem'
                ? t('Problem title', 'عنوان المشكلة')
                : kind === 'idea'
                  ? t('Title', 'العنوان')
                  : t('Subject', 'الموضوع')
            }
            placeholder={
              kind === 'problem'
                ? t('Briefly describe the problem', 'صف المشكلة باختصار')
                : kind === 'idea'
                  ? t('Give your idea a short title', 'اكتب عنواناً قصيراً لفكرتك')
                  : t('What do you need help with?', 'بماذا تحتاج إلى مساعدة؟')
            }
            value={subject}
            onChangeText={setSubject}
            maxLength={120}
            editable={!busy}
          />
          <FormField
            onFocus={revealInput}
            label={
              kind === 'idea'
                ? t('Your idea', 'فكرتك')
                : kind === 'problem'
                  ? t('What happened?', 'ماذا حدث؟')
                  : t('Message', 'الرسالة')
            }
            placeholder={
              kind === 'idea'
                ? t('Tell us what you would like to improve…', 'أخبرنا بما ترغب في تحسينه…')
                : kind === 'problem'
                  ? t('Describe the issue…', 'صف المشكلة…')
                  : t('Describe how we can help…', 'اشرح كيف يمكننا مساعدتك…')
            }
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={5000}
            editable={!busy}
          />
          {kind === 'problem' && (
            <FormField
              onFocus={revealInput}
              label={t('Steps to reproduce (optional)', 'خطوات التكرار (اختياري)')}
              placeholder={t('How can we reproduce it?', 'كيف يمكننا تكرار المشكلة؟')}
              value={steps}
              onChangeText={setSteps}
              multiline
              maxLength={3000}
              editable={!busy}
            />
          )}
          <View style={{ gap: spacing.sm }}>
            {preview && (
              <Image
                source={{ uri: preview }}
                style={{ width: '100%', height: 160, borderRadius: radii.md }}
                contentFit="contain"
              />
            )}
            <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              <Button
                variant="text"
                icon="photo"
                label={
                  attachment
                    ? t('Replace image', 'استبدال الصورة')
                    : kind === 'problem'
                      ? t('Add screenshot (optional)', 'إضافة لقطة شاشة (اختياري)')
                      : t('Add image (optional)', 'إضافة صورة (اختياري)')
                }
                disabled={busy}
                onPress={() => {
                  void choose();
                }}
              />
              {attachment && (
                <Button
                  variant="dangerText"
                  label={t('Remove', 'إزالة')}
                  disabled={busy}
                  onPress={() => {
                    setAttachment(undefined);
                    setPreview(undefined);
                  }}
                />
              )}
            </View>
          </View>
          {kind === 'problem' && (
            <View
              style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
            >
              <View style={{ flex: 1 }}>
                <AppText style={{ fontSize: 15, fontWeight: '500' }}>
                  {t('Include diagnostic information', 'تضمين معلومات التشخيص')}
                </AppText>
                <AppText variant="caption" muted>
                  {t(`Share app version and platform (${Platform.OS}) only.`, 'مشاركة إصدار التطبيق والمنصة فقط.')}
                </AppText>
              </View>
              <Switch
                accessibilityLabel={t('Include diagnostic information', 'تضمين معلومات التشخيص')}
                value={diagnostics}
                onValueChange={setDiagnostics}
                disabled={busy}
              />
            </View>
          )}
          {error && (
            <AppText accessibilityRole="alert" style={{ color: colors.errorText }}>
              {error}
            </AppText>
          )}
          <Button
            label={busy ? t('Submitting…', 'جارٍ الإرسال…') : copy.action}
            disabled={busy || !subject.trim() || !message.trim() || (kind !== 'idea' && !category)}
            onPress={() => {
              void submit();
            }}
          />
        </>
      )}
    </HelpLayout>
  );
}
