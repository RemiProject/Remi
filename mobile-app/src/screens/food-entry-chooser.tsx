import { useRef, useState } from 'react';
import { FoodPhotoField } from '@/components/food-photo-field';
import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionRow, AppText, Button, Card, IconButton, IconTile, PageHeader, Screen } from '@/components/ui/core';
import { useRemyTheme } from '@/theme/provider';
import { useLanguage } from '@/providers/language-provider';
import { foodEntryMessages } from '@/i18n/food-entry';
import { spacing } from '@/theme/tokens';

export default function FoodEntryChooser() {
  const { language } = useLanguage();
  const t = foodEntryMessages[language];
  const rtl = language === 'ar';
  const [photoRef, setPhotoRef] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const { colors } = useRemyTheme();
  const close = () => { if (!busyRef.current) { if (router.canGoBack()) router.back(); else router.replace('/'); } };
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><Screen rtl={rtl} contentGap={spacing.xl}>
    <PageHeader title={t.add} subtitle={t.intro} action={<IconButton icon="close" label={t.close} disabled={busy} onPress={close} rtl={rtl} />} />
    {/* One clear primary path; the rest are secondary rows, not competing cards. */}
    <Button label={t.manual} icon="edit" disabled={busy} onPress={() => router.replace('/food/manual')} />
    <AppText variant="caption" muted>{t.local}</AppText>
    <View style={{ gap: spacing.md }}>
      <AppText variant="heading" accessibilityRole="header">{t.methods}</AppText>
      <AppText variant="caption" muted>{t.intakeNote}</AppText>
      <FoodPhotoField photoRef={photoRef} disabled={false} onChange={setPhotoRef} onBusy={(value) => { busyRef.current = value; setBusy(value); }} Actions={IntakeActions} />
      {photoRef && <View style={{ gap: spacing.sm }}><Button label={t.usePhoto} disabled={busy} onPress={() => router.replace({ pathname: '/food/manual', params: { photoRef } })} /><Button label={t.removePhoto} variant="text" disabled={busy} onPress={() => setPhotoRef(undefined)} /></View>}
      <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        <ActionRow rtl={rtl} title={t.receipt} leading={<IconTile icon="receipt" />} disabled={busy} onPress={() => router.push('/receipt')} />
        <ActionRow rtl={rtl} title={rtl ? 'حفظ وصفة من رابط' : 'Save a recipe from a link'} leading={<IconTile icon="recipe" tone="accent" />} disabled={busy} onPress={() => router.push('/import-recipe')} divider />
      </Card>
    </View>
  </Screen></SafeAreaView>;
}
function IntakeActions({ takePhoto, choosePhoto, busy, photoRef }: { takePhoto: () => void; choosePhoto: () => void; busy: boolean; photoRef?: string }) {
  const { language } = useLanguage(); const t = foodEntryMessages[language]; const rtl = language === 'ar';
  return <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
    <ActionRow rtl={rtl} title={photoRef ? t.retake : t.camera} leading={<IconTile icon="camera" />} disabled={busy} onPress={takePhoto} />
    <ActionRow rtl={rtl} title={photoRef ? t.replacePhoto : t.gallery} leading={<IconTile icon="photo" tone="neutral" />} disabled={busy} onPress={choosePhoto} divider />
  </Card>;
}
