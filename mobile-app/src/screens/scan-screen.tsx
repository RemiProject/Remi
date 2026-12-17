import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, uiStyles } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import type { ReceiptFoodOption } from '@/domain/receipt-review';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { useLanguage } from '@/providers/language-provider';
import { isProductBarcode, productByBarcode, type BarcodeProduct } from '@/services/barcode-api';
import { feedback } from '@/services/feedback';
import { newFoodLog, submitFoodLog, type FoodLogInput } from '@/services/food-log';
import { operationKey } from '@/services/kitchen-api';
import { matchReceiptItems, receiveReceipt } from '@/services/receipt-api';
import { useRemyTheme } from '@/theme/provider';
import { barcodeAmountValid, barcodeReviewBlocker, barcodeReviewMessages } from '@/domain/barcode-review';
import { spacing } from '@/theme/tokens';
import { IntakeShell, intakeError } from './intake-shell';
import { Icon } from '@/components/ui/icon';
import { FilterChip, IconTile, MethodRow, SigButton, SigText, SurfaceCard, StatusMessage } from '@/components/ui/signature';

type Phase = { name: 'scanning' } | { name: 'looking'; code: string } | { name: 'found'; product: BarcodeProduct } | { name: 'missing'; code: string } | { name: 'done'; text: string };

export default function ScanScreen() {
  const { language } = useLanguage();
  return <IntakeShell title={language === 'ar' ? 'مسح الباركود' : 'Scan a barcode'}><ScanBody /></IntakeShell>;
}

function ScanBody() {
  const { language } = useLanguage(); const ar = language === 'ar'; const c = (en: string, a: string) => (ar ? a : en);
  // "for=log" comes from the food log: logging is the main action there, adding to the kitchen everywhere else.
  const { for: purpose } = useLocalSearchParams<{ for?: string }>(); const forLog = purpose === 'log';
  const { colors } = useRemyTheme(); const kitchen = useBackendKitchen();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>({ name: 'scanning' });
  const [typed, setTyped] = useState(''); const [showTyped, setShowTyped] = useState(false);
  const [food, setFood] = useState<ReceiptFoodOption | null>(null);
  const [amount, setAmount] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [searchText, setSearchText] = useState(''); const [found, setFound] = useState<ReceiptFoodOption[]>([]);
  const handling = useRef(false); const pendingLog = useRef<FoodLogInput | null>(null); const addKey = useRef(operationKey());

  const lookUp = async (code: string) => {
    if (handling.current || !isProductBarcode(code)) return;
    handling.current = true; setError(''); setPhase({ name: 'looking', code }); feedback.select();
    try {
      const product = await productByBarcode(code);
      if (!product) { setPhase({ name: 'missing', code }); return; }
      const label = product.label;
      setFood(product.match.food ?? product.match.alternatives[0] ?? null);
      // Kitchen: the whole pack. Log: one serving, or 100 g/ml when the label gives no serving.
      setAmount(forLog ? String(label?.servingG ?? 100) : product.packageSize ?? '1');
      pendingLog.current = null; addKey.current = operationKey();
      setPhase({ name: 'found', product });
    } catch (failure) { setError(intakeError(failure, language)); setPhase({ name: 'scanning' }); }
    finally { handling.current = false; }
  };
  const again = () => { setPhase({ name: 'scanning' }); setTyped(''); setError(''); setFood(null); setFound([]); setSearchText(''); };
  // When the product matches no catalogue food (or the wrong one), the person names it.
  const search = async () => {
    try { const [match] = await matchReceiptItems([searchText.trim()]); const list = [match?.food, ...(match?.alternatives ?? [])].filter((o): o is ReceiptFoodOption => !!o); setFound(list); if (list[0]) setFood(list[0]); else setError(c('No food by that name in the catalogue.', 'لا يوجد طعام بهذا الاسم في الكتالوج.')); }
    catch (failure) { setError(intakeError(failure, language)); }
  };

  const run = async (work: () => Promise<string>) => {
    if (busy) return; setBusy(true); setError('');
    try { const text = await work(); feedback.success(); setPhase({ name: 'done', text }); }
    catch (failure) { setError(intakeError(failure, language)); }
    finally { setBusy(false); }
  };
  const valid = barcodeAmountValid(amount);

  if (phase.name === 'done') return <SurfaceCard style={{gap:12}}><IconTile tone="fresh" icon="check" />
    <AppText variant="heading" accessibilityLiveRegion="polite">{phase.text}</AppText>
    <View style={uiStyles.wrap}><Button label={c('Scan another', 'مسح منتج آخر')} onPress={again} /><Button label={c('Done', 'تم')} variant="secondary" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} /></View>
  </SurfaceCard>;

  if (phase.name === 'found') {
    const { product } = phase; const label = product.label;
    const per = label?.per === '100ml' ? c('per 100 ml', 'لكل ١٠٠ مل') : c('per 100 g', 'لكل ١٠٠ جم');
    // Log in millilitres only when the label is per 100 ml and the food is measured that way; grams always work.
    const logUnit = label?.per === '100ml' && food?.defaultUnit === 'MILLILITER' ? 'MILLILITER' : 'GRAM';
    const kitchenUnit = product.packageUnit ?? (food?.defaultUnit === 'PIECE' ? 'PIECE' : 'GRAM');
    const unitWord = (unit: string) => ({ GRAM: c('g', 'جم'), MILLILITER: c('ml', 'مل'), PIECE: c('pieces', 'قطعة'), KILOGRAM: c('kg', 'كجم'), LITER: c('L', 'لتر') } as Record<string, string>)[unit] ?? unit;
    const options = [...found, product.match.food, ...product.match.alternatives].filter((o, i, all): o is ReceiptFoodOption => !!o && all.findIndex(x => x?.foodId === o.foodId) === i);
    const foodLabel = (o: ReceiptFoodOption) => (ar && o.arabicName ? o.arabicName : o.name);
    const rows: [string, number | null, string][] = label ? [
      [c('Energy', 'الطاقة'), label.calories, c('kcal', 'سعرة')], [c('Protein', 'بروتين'), label.proteinG, c('g', 'جم')], [c('Carbohydrates', 'كربوهيدرات'), label.carbsG, c('g', 'جم')],
      [c('of which sugars', 'منها سكريات'), label.sugarG, c('g', 'جم')], [c('Fat', 'دهون'), label.fatG, c('g', 'جم')], [c('Fibre', 'ألياف'), label.fiberG, c('g', 'جم')], [c('Sodium', 'صوديوم'), label.sodiumMg, c('mg', 'ملجم')],
    ] : [];
    const addToKitchen = () => run(async () => {
      if (!food) throw new Error(c('Choose what this is first.', 'اختر نوع الطعام أولًا.'));
      await receiveReceipt({ idempotencyKey: addKey.current, items: [{ foodId: food.foodId, amount: String(Number(amount)), unit: kitchenUnit as never, storageLocation: food.storageLocation }] });
      try { await kitchen.retry(); } catch { /* added; Kitchen refreshes when it opens */ }
      return c(`${product.name} is in your kitchen.`, `أُضيف ${product.nameAr ?? product.name} إلى مطبخك.`);
    });
    const log = () => run(async () => {
      if (!food) throw new Error(c('Choose what this is first.', 'اختر نوع الطعام أولًا.'));
      pendingLog.current ??= newFoodLog([{ foodId: food.foodId, amount: String(Number(amount)), unit: logUnit }], product.name);
      await submitFoodLog(pendingLog.current);
      return c(`Logged ${amount} ${unitWord(logUnit)} of ${product.name}.`, `سُجّل ${amount} ${unitWord(logUnit)} من ${product.nameAr ?? product.name}.`);
    });
    const unit = forLog ? logUnit : kitchenUnit;
    const review = barcodeReviewMessages[ar ? 'ar' : 'en'];
    const blocker = barcodeReviewBlocker({ foodChosen: !!food, amount });
    // Identity, then the match, amount and actions, then the long label: the confirm button is never pushed below the fold by nutrition rows.
    return <>
      <SurfaceCard style={{ gap: spacing.sm }}>
        <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconTile icon="barcode" tone="lemon" />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="heading">{ar && product.nameAr ? product.nameAr : product.name}</AppText>
            <AppText variant="caption" muted>{product.source === 'REMI' ? c('Remi catalogue', 'كتالوج ريمي') : 'Open Food Facts'}</AppText>
          </View>
        </View>
        <AppText variant="caption" muted>{[product.brand, product.packageSize && product.packageUnit ? `${Number(product.packageSize)} ${unitWord(product.packageUnit)}` : null, product.barcode].filter(Boolean).join(' · ')}</AppText>
        {!food && <AppText variant="label" accessibilityLiveRegion="polite">{review.packageFound}</AppText>}
      </SurfaceCard>
      <SurfaceCard style={{ gap: spacing.sm }}>
        <AppText variant="label">{c('In Remi this is', 'في ريمي هذا')}</AppText>
        {options.length ? <View style={uiStyles.wrap}>{options.slice(0, 4).map(o => <FilterChip key={o.foodId} disabled={busy} label={foodLabel(o)} selected={food?.foodId === o.foodId} onPress={() => setFood(o)} />)}</View>
          : <AppText muted>{c('Remi could not tell which food this is. Name it below.', 'لم يتعرّف ريمي على نوع هذا الطعام. اكتب اسمه بالأسفل.')}</AppText>}
        <View style={[uiStyles.row, { alignItems: 'flex-end' }]}><View style={{ flex: 1 }}><FormField label={c('Or name the food (e.g. "orange juice")', 'أو اكتب اسم الطعام (مثل «عصير برتقال»)')} value={searchText} onChangeText={setSearchText} /></View>
          <Button label={c('Find', 'بحث')} variant="secondary" disabled={!searchText.trim() || busy} onPress={() => { void search(); }} /></View>
        {product.match.confidence === 'MEDIUM' && food?.foodId === product.match.food?.foodId && <AppText variant="caption" muted>{c('Check this match before adding.', 'تحقّق من المطابقة قبل الإضافة.')}</AppText>}
        <View style={[uiStyles.row, { alignItems: 'flex-end', gap: 8 }]}>
          <Button label="−" accessibilityLabel={c('Decrease amount', 'إنقاص الكمية')} variant="secondary" disabled={busy || !valid} onPress={() => setAmount(String(Math.max(0, Math.round((Number(amount) - 1) * 1000) / 1000)))} />
          <View style={{ flex: 1 }}><FormField label={forLog ? c(`How much did you have (${unitWord(unit)})`, `كم تناولت (${unitWord(unit)})`) : c(`Amount to add (${unitWord(unit)})`, `الكمية المضافة (${unitWord(unit)})`)} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" /></View>
          <Button label="+" accessibilityLabel={c('Increase amount', 'زيادة الكمية')} variant="secondary" disabled={busy} onPress={() => setAmount(String(Math.round(((valid ? Number(amount) : 0) + 1) * 1000) / 1000))} />
        </View>
        {error !== '' && <AppText accessibilityRole="alert">{error}</AppText>}
        {blocker && !busy && <AppText variant="caption" muted accessibilityLiveRegion="polite">{review[blocker]}</AppText>}
        <View style={uiStyles.wrap}>
          <Button label={busy ? c('Saving…', 'جارٍ الحفظ…') : forLog ? c('Log as eaten', 'سجّل كمأكول') : c('Add to kitchen', 'أضف إلى المطبخ')} disabled={busy || blocker !== null} onPress={() => { void (forLog ? log() : addToKitchen()); }} />
          {/* Only switches what the primary action does, so it never waits for a match or amount. */}
          <Button label={forLog ? c('Add to kitchen instead', 'أضف إلى المطبخ بدلًا') : c('Log as eaten', 'سجّل كمأكول')} variant="secondary" disabled={busy}
            onPress={() => { if (forLog) { setAmount(product.packageSize ?? '1'); router.setParams({ for: 'kitchen' }); } else { setAmount(String(label?.servingG ?? 100)); router.setParams({ for: 'log' }); } }} />
        </View>
        <Button label={c('Scan another', 'مسح منتج آخر')} variant="text" onPress={again} />
      </SurfaceCard>
      <SurfaceCard style={{ gap: spacing.sm }}>
        {label ? <View accessibilityLabel={c('Nutrition label', 'الملصق الغذائي')} style={{ gap: 0 }}>
          <AppText variant="label" style={{ marginTop: spacing.sm }}>{c('Label', 'الملصق')} · {per}</AppText>
          {rows.filter(([, value]) => value !== null).map(([name, value, suffix], index) => <View key={name} style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 36, alignItems: 'center', borderTopWidth: index ? 1 : 0, borderColor: colors.divider }}>
            <AppText>{name}</AppText><AppText variant="label" style={{ fontVariant: ['tabular-nums'] }}>{Math.round(value! * 10) / 10} {suffix}</AppText>
          </View>)}
          {label.source && <AppText variant="caption" muted>{c(`Label values from ${label.source}.`, `قيم الملصق من ${label.source}.`)}</AppText>}
        </View> : <AppText muted>{c("This product's label isn't on file. Nutrition comes from the food it's matched to.", 'ملصق هذا المنتج غير متوفر. تأتي القيم الغذائية من الطعام المطابق له.')}</AppText>}
      </SurfaceCard>
    </>;
  }

  const scanning = phase.name === 'scanning';
  const voice = () => router.replace({ pathname: '/receipt', params: { mode: 'purchase' } });
  return <>
    {!showTyped && phase.name !== 'missing' && <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: colors.captureSurface }}>
      {permission?.granted ? <View style={{ aspectRatio: 1.07 }}>
        <CameraView style={{ flex: 1 }} facing="back" active={scanning} barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onMountError={() => { setShowTyped(true); setError(c('Camera unavailable. Enter the number below.', 'الكاميرا غير متاحة. أدخل الرقم أدناه.')); }}
          onBarcodeScanned={scanning ? ({ data }) => { void lookUp(data); } : undefined}
          accessibilityLabel={c('Camera viewfinder for barcodes', 'عدسة الكاميرا لمسح الباركود')} />
        <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', width: '80%', top: '28%', height: '40%', justifyContent: 'space-between' }}>
          {[true,false].map(top => <View key={String(top)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[true,false].map(start => <View key={String(start)} style={{ width: 32, height: 32, borderColor: colors.lemon,
              borderTopWidth: top ? 3 : 0, borderBottomWidth: top ? 0 : 3, borderStartWidth: start ? 3 : 0, borderEndWidth: start ? 0 : 3 }} />)}
          </View>)}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 16, alignSelf: 'center', backgroundColor: colors.scrim, borderRadius: 14, padding: 10 }}>
          <SigText role="supporting" color="#FFFFFF">{c('Align the lines inside the frame', 'حاذِ الخطوط داخل الإطار')}</SigText>
        </View>
      </View> : <View style={{ padding: 24, gap: 18, alignItems: 'center' }}>
        <Icon name="barcode" size={68} color={colors.lemon} />
        <SigText role="body" color="#FFFFFF" style={{ textAlign: 'center' }}>{permission && !permission.canAskAgain ? c('Camera access is off. Enable it in Settings or type the barcode.', 'الوصول للكاميرا متوقف. فعّله من الإعدادات أو اكتب الباركود.') : c('Allow camera access to scan a package.', 'اسمح باستخدام الكاميرا لمسح باركود العبوة.')}</SigText>
        {(!permission || permission.canAskAgain) && <SigButton icon="camera" label={c('Allow camera', 'السماح بالكاميرا')} onPress={() => { void requestPermission(); }} />}
      </View>}
    </View>}
    {phase.name === 'looking' && <StatusMessage text={c('Looking up', 'جارٍ البحث عن')+' '+phase.code+'…'} />}
    {phase.name === 'missing' && <SurfaceCard style={{gap:10}}>
      <SigText role="detailTitle">{c('Not found', 'غير موجود')}</SigText>
      <AppText>{c(phase.code+' was not found in Remi or Open Food Facts. Try entering the food by name.', 'لم نجد '+phase.code+' في ريمي أو Open Food Facts. جرّب إدخال اسم الطعام.')}</AppText>
      <SigButton icon="barcode" label={c('Scan another', 'مسح منتج آخر')} onPress={() => { again(); setShowTyped(false); }} />
    </SurfaceCard>}
    {!!error && <StatusMessage error text={error} />}
    {showTyped && <SurfaceCard style={{gap:12}}>
      <FormField label={c('Barcode number', 'رقم الباركود')} autoFocus editable={phase.name!=='looking'} value={typed}
        onChangeText={value => { if (phase.name === 'missing') again(); setTyped(value.replace(/[٠-٩]/g, d => String(d.charCodeAt(0)-1632)).replace(/[^0-9]/g, '')); }}
        keyboardType="number-pad" />
      <SigButton icon="search" label={c('Look up', 'بحث')} disabled={!isProductBarcode(typed) || phase.name === 'looking'} onPress={() => { void lookUp(typed); }} />
    </SurfaceCard>}
    <SurfaceCard padded={false}>
      <MethodRow icon={showTyped ? 'camera' : 'keyboard'} tone="brand" disabled={phase.name==='looking'}
        title={showTyped ? c('Use camera','استخدم الكاميرا') : c('Type the barcode number','اكتب رقم الباركود')}
        onPress={() => { if (phase.name==='missing') again(); setShowTyped(!showTyped); }} />
      <MethodRow divider icon="mic" tone="bloom" disabled={phase.name==='looking'} title={c('Say or type the product', 'قل أو اكتب اسم المنتج')} onPress={voice} />
    </SurfaceCard>
    <SigText role="supporting" color={colors.textSecondary}>{c('Remi checks its regional catalogue first, then Open Food Facts.', 'يبحث ريمي في الكتالوج المحلي أولًا، ثم في Open Food Facts.')}</SigText>
  </>;
}
