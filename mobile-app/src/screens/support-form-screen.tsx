import { useEffect, useRef, useState } from 'react';
import { BackHandler, Modal, Platform, Pressable, Switch, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Button, Card } from '@/components/ui/core';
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
  return <SupportForm key={useKitchenIdentity()} />;
}
function SupportForm() {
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
  const [categoryOpen, setCategoryOpen] = useState(false);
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
  useEffect(() => {
    if (!categoryOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setCategoryOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [categoryOpen]);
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
  const categoryLabel = supportCategories[language].find((x) => x.id === category)?.label;
  return (
    <HelpLayout title={copy.title}>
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
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: categoryOpen }}
            onPress={() => setCategoryOpen(true)}
            style={{
              minHeight: 50,
              paddingHorizontal: spacing.md,
              borderRadius: radii.md,
              borderWidth: 1,
              borderColor: colors.inputBorder,
              backgroundColor: colors.inputSurface,
              direction: ar ? 'rtl' : 'ltr',
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <View style={{ flex: 1 }}>
              <AppText variant="caption" muted>
                {kind === 'idea' ? t('Category (optional)', 'الفئة (اختياري)') : t('Category', 'الفئة')}
              </AppText>
              <AppText>{categoryLabel ?? t('Select a category', 'اختر فئة')}</AppText>
            </View>
            <Icon name="chevronDown" size={18} color={colors.textSubtle} />
          </Pressable>
          <FormField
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
            <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: spacing.sm }}>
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
              <Switch value={diagnostics} onValueChange={setDiagnostics} disabled={busy} />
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
      <Modal visible={categoryOpen} transparent animationType="slide" onRequestClose={() => setCategoryOpen(false)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Close category picker', 'إغلاق اختيار الفئة')}
          onPress={() => setCategoryOpen(false)}
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{
              padding: spacing.lg,
              paddingBottom: spacing.xxl,
              borderTopStartRadius: radii.lg,
              borderTopEndRadius: radii.lg,
              backgroundColor: colors.modalSurface,
              gap: spacing.sm,
            }}
          >
            <View
              style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center' }}
            />
            <AppText style={{ fontSize: 18, fontWeight: '600', textAlign: 'center' }}>
              {t('Select a category', 'اختر فئة')}
            </AppText>
            {supportCategories[language].map((x) => (
              <Pressable
                key={x.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: category === x.id }}
                onPress={() => {
                  setCategory(x.id);
                  setCategoryOpen(false);
                }}
                style={{
                  minHeight: 48,
                  direction: ar ? 'rtl' : 'ltr',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: category === x.id ? colors.primary : colors.inputBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {category === x.id && (
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} />
                  )}
                </View>
                <AppText>{x.label}</AppText>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </HelpLayout>
  );
}
