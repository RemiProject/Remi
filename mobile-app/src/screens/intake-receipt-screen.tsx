import AsyncStorage from '@react-native-async-storage/async-storage';
import { activeHouseholdKey, resolveActiveHousehold } from '@/services/active-household-service';
import { getBackend } from '@/services/backend';
import { getAuth } from '@/services/auth';
import { pendingReceipt } from '@/services/pending-receipt';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon } from '@/components/ui/icon';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Badge, Button, Card, Chip, SectionHeader, uiStyles } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { FoodPhotoField } from '@/components/food-photo-field';
import { useAuth } from '@/providers/auth-provider';
import { useLanguage } from '@/providers/language-provider';
import { useBackendKitchen } from '@/providers/backend-kitchen-provider';
import { parseReceipt, type ReceiptParse } from '@/domain/receipt-parser';
import { parseSpokenItems } from '@/domain/spoken-items';
import { VoiceInput } from '@/components/voice-input';
import { amountValid, buildReview, groupByCategory, probableExpiry, RECEIPT_UNITS, receiptFailureOutcome, submission, withFood, type ReceiptFoodOption, type ReviewLine, type Storage } from '@/domain/receipt-review';
import { matchReceiptItems, receiveBoundReceipt, type ReceiveReceiptInput } from '@/services/receipt-api';
import { scanReceipt } from '@/services/receipt-ocr';
import { uploadKitchenImage } from '@/services/intake-media';
import { receiptReviewCopy } from '@/i18n/receipt-review';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';
import LocalReceiptScreen from './receipt-screen';
import { isBackendInventoryEnabled } from '@/services/inventory-feature';
import { IntakeShell, intakeError } from './intake-shell';
import { feedback } from '@/services/feedback';
import { StudioPanel } from '@/components/add-studio/add-studio-ui';
import { AddStudioArt } from '@/components/add-studio/add-studio-art';

type Language = 'en' | 'ar';
// The app edits these three; room temperature is Pantry.
const STORAGES: Storage[] = ['FRIDGE', 'FREEZER', 'PANTRY', 'COUNTER'];
const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const foodName = (food: ReceiptFoodOption, language: Language) => language === 'ar' && food.arabicName ? food.arabicName : food.name.charAt(0).toUpperCase() + food.name.slice(1);

export default function IntakeReceiptScreen() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  if (!isBackendInventoryEnabled()) return <LocalReceiptScreen />;
  const title = mode === 'purchase' ? (language === 'ar' ? 'أضف مشترياتك' : 'Add purchases') : receiptReviewCopy[language].title;
  return <IntakeShell title={title}><ReceiptBody key={`${user?.id}:${mode === 'purchase' ? 'purchase' : 'receipt'}`} /></IntakeShell>;
}

type Phase = { name: 'capture' } | { name: 'review'; parse: ReceiptParse } | { name: 'done'; added: number; replayed: boolean };
type Busy = '' | 'reading' | 'matching' | 'adding' | 'saving';

function ReceiptBody() {
  const { language } = useLanguage();
  const t = receiptReviewCopy[language];
  const kitchen = useBackendKitchen();
  const [phase, setPhase] = useState<Phase>({ name: 'capture' });
  const [photoRef, setPhotoRef] = useState<string>();
  const [picking, setPicking] = useState(false);
  const [typed, setTyped] = useState('');
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const purchaseMode = mode === 'purchase';
  const [showTyped, setShowTyped] = useState(purchaseMode);
  const [lines, setLines] = useState<ReviewLine[]>([]);
  const [busy, setBusy] = useState<Busy>('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [uploadedRef, setUploadedRef] = useState('');
  const [addedSoFar, setAddedSoFar] = useState(0);
  // One key per reviewed receipt: retrying a failed add can't add the same foods twice.
  const key = useRef(newKey());
  // A confirmation whose outcome is unknown is resent exactly (same key, lines, order and fields), and the review stays frozen until it settles.
  const pending = useRef<{ input: Parameters<typeof receiveReceipt>[0]; keys: string[]; missing: string[] } | null>(null);
  const [locked, setLocked] = useState(false);
  const guard = useRef(false);
  const { user } = useAuth();
  const owner = user?.id;
  const journal = useMemo(() => owner ? pendingReceipt(owner) : null, [owner]);
  const [resume, setResume] = useState<ReceiveReceiptInput | null | undefined>();
  const [readError, setReadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const household = useRef('');
  const identity = useRef(getAuth().getIdentityRevision());
  useEffect(() => {
    let active = true;
    if (owner && journal) {
      void journal.read().then(async saved => {
        const id = saved?.household ?? await AsyncStorage.getItem(activeHouseholdKey(getBackend().storageUrl, owner));
        if (!active) return;
        household.current = id ?? '';
        setResume(saved?.input ?? null);
      }).catch(() => { if (active) setReadError(true); });
    }
    return () => { active = false; };
  }, [owner, journal, attempt]);
  async function receiveReceipt(input: ReceiveReceiptInput) {
    const auth = getAuth();
    const check = () => {
      if (identity.current !== auth.getIdentityRevision()) throw Error('Session changed');
    };
    check();
    if (!journal || !owner) throw Error('Missing owner');
    if (!household.current) household.current = (await resolveActiveHousehold(auth, AsyncStorage)).id;
    check();
    await journal.stage(household.current, input);
    check();
    const current = await auth.getIdentityContext();
    if (current.userId !== owner) throw Error('Account changed');
    const selected = await resolveActiveHousehold(auth, AsyncStorage);
    check();
    if (selected.id !== household.current) throw Error('Return to the original kitchen');
    try {
      const result = await receiveBoundReceipt(input, selected.id);
      await journal.finish(input.idempotencyKey);
      return result;
    } catch (failure) {
      if (receiptFailureOutcome(failure) === 'rejected') await journal.finish(input.idempotencyKey);
      throw failure;
    }
  }


  const run = async (state: Busy, work: () => Promise<void>) => {
    if (guard.current) return;
    guard.current = true; setBusy(state); setError(''); setNotice('');
    try { await work(); } catch (failure) { setError(state === 'adding' ? (pending.current ? t.saveFailed : t.saveRejected) : state === 'saving' ? intakeError(failure, language) : t.matchFailed); }
    finally { guard.current = false; setBusy(''); }
  };
  const review = async (printed: string[]) => reviewParse(parseReceipt(printed), printed.join('\n'));
  /** Typed text: receipt lines when it has prices, otherwise a plain list ("2 tomatoes, milk") read like speech. */
  const reviewTyped = async (text: string) => {
    const parse = parseReceipt(text.split(/\r?\n/));
    return reviewParse(parse.items.length ? parse : parseSpokenItems(text.replace(/\r?\n/g, ', ')), text);
  };
  /** Receipt rows and spoken lists both arrive here as receipt-shaped items. */
  const reviewParse = async (parse: ReceiptParse, text: string) => {
    if (!parse.items.length) { setNotice(t.noFood); setShowTyped(true); setTyped(text); return; }
    setBusy('matching');
    const matches = await matchReceiptItems(parse.items.map(item => item.name));
    household.current = (await resolveActiveHousehold(getAuth(), AsyncStorage)).id;
    setLines(buildReview(parse, matches)); key.current = newKey(); pending.current = null; setLocked(false);
    setPhase({ name: 'review', parse });
  };
  const read = () => run('reading', async () => {
    if (!photoRef) return;
    const result = await scanReceipt(photoRef);
    if (result.status === 'success') return review(result.rows);
    setShowTyped(true); setNotice(result.status === 'unavailable' ? t.unavailable : t.unreadable);
  });
  const add = () => run('adding', async () => {
    if (phase.name !== 'review') return;
    if (!pending.current) {
      const { items, keys, missing } = submission(lines);
      if (!items.length) { setError(t.missing(missing.length)); return; }
      pending.current = { input: { idempotencyKey: key.current, purchaseDate: phase.parse.date ?? undefined, items }, keys, missing };
    }
    const { input, keys, missing } = pending.current;
    let done: Awaited<ReturnType<typeof receiveReceipt>>;
    try { done = await receiveReceipt(input); }
    catch (failure) {
      if (receiptFailureOutcome(failure) === 'unknown') setLocked(true);
      // The server answered: nothing was stored, so the person may edit and the next attempt is a new receipt.
      else { pending.current = null; key.current = newKey(); setLocked(false); }
      throw failure;
    }
    pending.current = null; setLocked(false);
    try { await kitchen.retry(); } catch { /* The foods were added; Kitchen refreshes when it opens. */ }
    // Foods still waiting for an amount stay on screen; the next add is a new request.
    const rest = lines.filter(line => !keys.includes(line.key));
    if (missing.length) { key.current = newKey(); setLines(rest); setAddedSoFar(count => count + done.added); setNotice(t.addedSome(done.added, missing.length)); return; }
    feedback.success();
    setPhase({ name: 'done', added: addedSoFar + done.added, replayed: done.replayed });
  });
  const restart = () => { pending.current = null; setLocked(false); key.current = newKey(); setAddedSoFar(0); setPhase({ name: 'capture' }); setLines([]); setPhotoRef(undefined); setTyped(''); setShowTyped(purchaseMode); setNotice(''); setError(''); };

  if (resume === undefined) return <StudioPanel tone="mint">
    {readError ? <Button label={language === 'ar' ? 'إعادة المحاولة' : 'Retry'} onPress={() => { setReadError(false); setAttempt(x => x + 1); }} /> : <AppText>…</AppText>}
  </StudioPanel>;
  if (resume) return <StudioPanel tone="mint">
    <AppText>{language === 'ar' ? 'إيصال سابق غير مؤكد. ارجع إلى نفس المطبخ وأعد إرساله بنفس الكميات.' : 'A previous receipt is unconfirmed. Return to the same kitchen and retry the original quantities.'}</AppText>
    <AppText>{resume.items.map(item => item.amount + ' ' + item.unit).join(', ')}</AppText>
    {!!error && <AppText>{error}</AppText>}
    <Button disabled={!!busy} label={language === 'ar' ? 'تأكيد الإيصال' : 'Retry receipt'} onPress={() => void run('adding', async () => {
      try {
        const done = await receiveReceipt(resume);
        setResume(null);
        setPhase({ name: 'done', added: done.added, replayed: done.replayed });
        await kitchen.retry().catch(() => undefined);
      } catch (failure) {
        if (receiptFailureOutcome(failure) === 'rejected') { setResume(null); setError(t.saveRejected); }
        else setError(t.saveFailed);
      }
    })} />
  </StudioPanel>;
  if (phase.name === 'done') return <StudioPanel tone="mint">
    <AppText variant="heading" accessibilityLiveRegion="polite">{phase.replayed ? t.alreadyAdded : t.added(phase.added)}</AppText>
    <View style={uiStyles.wrap}><Button label={t.openKitchen} onPress={() => router.replace('/kitchen')} /><Button label={t.another} variant="secondary" onPress={restart} /></View>
  </StudioPanel>;

  if (phase.name === 'review') return <ReviewView purchaseMode={purchaseMode} parse={phase.parse} lines={lines} setLines={setLines} busy={busy !== ''} locked={locked} adding={busy === 'adding'} error={error} notice={notice} language={language} onAdd={() => { void add(); }} onRestart={restart} />;

  const ar = language === 'ar';
  return <>
    <View style={{ alignItems: 'center', gap: 12 }}>
      {(!photoRef || purchaseMode) && <View style={{ alignSelf: 'stretch', minHeight: 160, borderRadius: 24, backgroundColor: purchaseMode ? '#E3EEFC' : '#DFF2D9', alignItems: 'center', justifyContent: 'center' }}>
        {purchaseMode ? <AddStudioArt kind="voice" size={132} /> : <ReceiptCaptureArt />}
      </View>}
      <AppText variant="heading">{purchaseMode ? (ar ? 'ماذا اشتريت؟' : 'What did you buy?') : photoRef ? (ar ? 'راجع الصورة' : 'Check your photo') : (ar ? 'التقط. راجع. أضف.' : 'Snap. Review. Add.')}</AppText>
      <AppText muted>{purchaseMode ? (ar ? 'راجع القائمة قبل إضافتها.' : 'Review your list before adding it.') : (ar ? 'تأكد من وضوح كل سطر في الصورة.' : 'Keep every line in focus and in the frame.')}</AppText>
    </View>
    {!purchaseMode && <>
    <FoodPhotoField label={t.photo} note={ar ? 'صورة الإيصال خاصة بحسابك.' : 'The receipt photo is private to your account.'} photoRef={photoRef} onChange={ref => { setPhotoRef(ref); setNotice(''); setUploadedRef(''); }} disabled={busy !== ''} onBusy={setPicking} Actions={ReceiptPhotoActions} />
    {photoRef && <Button label={ar ? 'أزل الصورة' : 'Remove photo'} variant="text" disabled={busy !== '' || picking} onPress={() => { setPhotoRef(undefined); setUploadedRef(''); setNotice(''); }} />}
    {photoRef && <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: !photoRef || busy !== '' || picking, busy: busy !== '' }} disabled={!photoRef || busy !== '' || picking} onPress={() => { void read(); }} style={{ minHeight: 52, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#197443', opacity: !photoRef || busy !== '' || picking ? 0.55 : 1 }}>
        <AppText variant="label" style={{ color: '#FFFFFF' }}>{busy === 'reading' ? t.reading : busy === 'matching' ? t.matching : t.read}</AppText>
      </Pressable>
      <Button label={uploadedRef === photoRef && photoRef ? (ar ? 'حُفظت الصورة' : 'Image saved') : (ar ? 'حفظ صورة الإيصال' : 'Save receipt image')} variant="secondary" disabled={!photoRef || busy !== '' || picking || uploadedRef === photoRef}
        onPress={() => { void run('saving', async () => { if (photoRef) { await uploadKitchenImage(photoRef, 'RECEIPT'); setUploadedRef(photoRef); setNotice(ar ? 'حُفظت الصورة في أرشيف صور الأسرة.' : 'Saved to your household image archive.'); } }); }} />
    </View>}
    </>}
    {purchaseMode && <VoiceInput prompt={ar ? 'قل ما اشتريته' : 'Say what you bought'} disabled={busy !== '' || picking}
      example={ar ? 'مثال: «كيلو طماطم و٢ لتر لبن وعلبة جبنة»' : 'For example: "two kilos of tomatoes, a litre of milk and some basil"'}
      onResult={text => { setTyped(text); setShowTyped(true); }} />}
    {notice !== '' && <AppText accessibilityLiveRegion="polite">{notice}</AppText>}
    {error !== '' && <AppText accessibilityRole="alert">{error}</AppText>}
    {!showTyped ? <Button label={t.typeInstead} variant="text" onPress={() => setShowTyped(true)} /> : <>
      <FormField label={purchaseMode ? (ar ? 'المشتريات' : 'Purchases') : t.typeLabel} hint={purchaseMode ? (ar ? 'اكتب مشترياتك أو صحّح النص قبل المراجعة.' : 'Type or correct your purchases before review.') : t.typeHint} value={typed} onChangeText={setTyped} multiline editable={busy === ''} />
      <Button label={busy === 'matching' ? t.matching : t.readText} variant="secondary" disabled={!typed.trim() || busy !== ''} onPress={() => { void run('matching', () => reviewTyped(typed)); }} />
    </>}
  </>;
}

function ReceiptCaptureArt() {
  return <Svg width="100%" height={156} viewBox="0 0 280 156" accessible={false}>
    <Path d="M7 117c23-22 45-23 72-9 29 15 54 14 84-7 38-26 81-24 110 13v29H7z" fill="#C1DFB6" />
    <Path d="M40 123c-10-19-3-35 16-42 9 15 4 30-16 42m8 0c11-21 25-25 40-17-7 14-20 20-40 17m185 1c-13-17-8-32 8-44 13 15 10 30-8 44" fill="#69A76A" />
    <Path d="M96 28h89l-9 100-9-7-9 7-9-7-9 7-9-7-9 7-9-7-8 7z" fill="#AAC69D" />
    <Path d="M98 22h84l-7 100-9-6-8 6-9-6-8 6-9-6-8 6-9-6-8 6z" fill="#FFFCF1" />
    <Path d="M118 44h43m-45 13h34m-31 17h43m-43 12h25m-24 13h39" stroke="#8FAB9D" strokeWidth="3" strokeLinecap="round" />
    <Path d="M79 45V29q0-9 9-9h16m73 0h16q9 0 9 9v16m0 62v16q0 9-9 9h-16m-73 0H88q-9 0-9-9v-16" stroke="#176B40" strokeWidth="4" strokeLinecap="round" fill="none" />
    <Circle cx="65" cy="56" r="4" fill="#EAA843" /><Circle cx="217" cy="68" r="5" fill="#EAA843" />
  </Svg>;
}

function ReceiptPhotoActions({ takePhoto, choosePhoto, busy, photoRef }: { takePhoto: () => void; choosePhoto: () => void; busy: boolean; photoRef?: string }) {
  const { language } = useLanguage();
  const { colors } = useRemyTheme();
  const ar = language === 'ar';
  return <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', gap: 8 }}>
    {([
      ['camera', photoRef ? (ar ? 'أعد التصوير' : 'Retake photo') : (ar ? 'التقط صورة' : 'Take photo'), takePhoto],
      ['photo', ar ? 'المعرض' : 'Gallery', choosePhoto],
    ] as const).map(([icon, label, onPress], index) => <Pressable key={icon} accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={onPress} style={{ flex: 1, minHeight: 62, padding: 8, gap: 4, borderRadius: 16, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.55 : 1, backgroundColor: index === 0 ? '#176B40' : colors.inputSurface }}>
      <Icon name={icon} size={20} color={index === 0 ? '#FFFFFF' : colors.primary} />
      <AppText variant="label" style={{ textAlign: 'center', color: index === 0 ? '#FFFFFF' : colors.text }}>{label}</AppText>
    </Pressable>)}
  </View>;
}

function ReviewView({ purchaseMode, parse, lines, setLines, busy, locked, adding, error, notice, language, onAdd, onRestart }: {
  purchaseMode: boolean;
  parse: ReceiptParse; lines: ReviewLine[]; setLines: (update: (lines: ReviewLine[]) => ReviewLine[]) => void;
  busy: boolean; locked: boolean; adding: boolean; error: string; notice: string; language: Language; onAdd: () => void; onRestart: () => void;
}) {
  const t = receiptReviewCopy[language];
  const { colors } = useRemyTheme();
  const [showSkipped, setShowSkipped] = useState(false);
  const { groups, unmatched } = useMemo(() => groupByCategory(lines), [lines]);
  const update = (lineKey: string, change: (line: ReviewLine) => ReviewLine) => setLines(all => all.map(line => line.key === lineKey ? change(line) : line));
  const { items: ready, missing } = submission(lines);
  const chosen = ready.length;
  const money = (value: number) => value.toLocaleString(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const date = parse.date ? new Date(`${parse.date}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }) : t.today;
  const skipped = parse.ignored;
  const category = (code: string, name: string) => (language === 'ar' && t.categories[code]) || name;

  return <>
    <View style={{ backgroundColor: '#197443', borderRadius: 24, padding: 16, direction: language === 'ar' ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="heading" style={{ color: '#FFFFFF' }}>{purchaseMode ? (language === 'ar' ? 'راجع مشترياتك' : 'Review purchases') : (language === 'ar' ? 'راجع الإيصال' : 'Review receipt')}</AppText>
        <AppText style={{ color: '#FFFFFF' }} accessibilityLiveRegion="polite">{language === 'ar' ? 'جاهزة للإضافة' : 'Ready to add'} · {chosen.toLocaleString(language)}</AppText>
      </View>
      <AddStudioArt kind={purchaseMode ? 'voice' : 'receipt'} size={68} />
    </View>
    <View style={{ gap: spacing.sm }}>
      {parse.store && <AppText variant="heading">{parse.store}</AppText>}
      <AppText muted>{t.purchased}: {date}</AppText>
      <AppText>{t.found(lines.filter(line => line.food).length)} · {t.skippedCount(skipped.length + unmatched.length)}</AppText>
      {parse.check.status === 'match' && <Badge tone="success" label={t.checkMatch(money(parse.check.printed!))} />}
      {parse.check.status === 'mismatch' && <Badge tone="warning" label={t.checkMismatch(money(parse.check.itemsSum), money(parse.check.printed!))} />}
      <AppText variant="caption" muted>{t.tickHint}</AppText>
      {missing.length > 0 && <AppText variant="caption" style={{ color: colors.warningText }}>{t.needAmount(missing.length)}</AppText>}
      {notice !== '' && <AppText accessibilityLiveRegion="polite">{notice}</AppText>}
    </View>

    {groups.map(group => <View key={group.code} style={{ gap: spacing.sm }}>
      <SectionHeader title={category(group.code, group.name)} />
      {group.lines.map(line => <ReviewRow key={line.key} line={line} language={language} disabled={busy || locked} purchaseDay={parse.date ?? todayDay()} onChange={change => update(line.key, change)} />)}
    </View>)}

    {unmatched.length > 0 && <View style={{ gap: spacing.sm }}>
      <SectionHeader title={t.unmatched} />
      <AppText muted>{t.unmatchedHint}</AppText>
      {unmatched.map(line => <ReviewRow key={line.key} line={line} language={language} disabled={busy || locked} purchaseDay={parse.date ?? todayDay()} onChange={change => update(line.key, change)} />)}
    </View>}

    {skipped.length > 0 && <View style={{ gap: spacing.sm }}>
      <Button label={showSkipped ? t.hideSkipped : t.showSkipped(skipped.length)} variant="text" onPress={() => setShowSkipped(value => !value)} />
      {showSkipped && <Card style={{ gap: spacing.sm }}>
        {skipped.map((line, index) => <View key={index} style={[uiStyles.row, { justifyContent: 'space-between', gap: spacing.sm }]}>
          <AppText variant="caption" style={uiStyles.grow} numberOfLines={2}>{line.text}</AppText><AppText variant="caption" muted>{t.reasons[line.reason]}</AppText>
        </View>)}
      </Card>}
    </View>}

    {error !== '' && <AppText accessibilityRole="alert">{error}</AppText>}
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || chosen === 0, busy: adding }}
        disabled={busy || chosen === 0} onPress={onAdd}
        style={{ minHeight: 52, padding: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: '#197443', opacity: busy || chosen === 0 ? 0.55 : 1 }}>
        <AppText variant="label" style={{ color: '#FFFFFF', textAlign: 'center' }}>{adding ? t.adding : chosen === 0 && missing.length ? t.enterAmounts : t.addAll(chosen)}</AppText>
      </Pressable>
      <Button label={purchaseMode ? (language === 'ar' ? 'ابدأ قائمة جديدة' : 'Start a new list') : t.retake} variant="text" disabled={busy || locked} onPress={onRestart} />
    </View>
  </>;
}

function ReviewRow({ line, language, disabled, purchaseDay, onChange }: { line: ReviewLine; language: Language; disabled: boolean; purchaseDay: string; onChange: (change: (line: ReviewLine) => ReviewLine) => void }) {
  const t = receiptReviewCopy[language];
  const { colors } = useRemyTheme();
  const [searching, setSearching] = useState(false);
  const [editing, setEditing] = useState(false);
  const have = line.food && line.match.food?.foodId === line.food.foodId ? line.match.inKitchen : [];
  const missingAmount = line.include && !amountValid(line.amount);
  // Lines that need a decision open by themselves; confident ones stay one line tall.
  const open = line.include && (editing || missingAmount || line.check);
  const amountText = amountValid(line.amount) ? `${Number(line.amount).toLocaleString(language)} ${t.units[line.unit]}` : '';
  const ar = language === 'ar';
  const adjust = (delta: number) => onChange(current => ({
    ...current, amount: String(Math.max(0, Math.round(((Number(current.amount) || 0) + delta) * 1000) / 1000)), check: false,
  }));

  return <Card style={{ gap: spacing.sm }}>
    <View style={[uiStyles.row, { gap: spacing.sm, alignItems: 'flex-start' }]}>
      <AddStudioArt kind={line.food ? 'ingredient' : 'receipt'} size={44} />
      <View style={[uiStyles.grow, { gap: 2 }]}>
        <AppText variant="label" style={{ color: line.food && !line.include ? colors.textSecondary : colors.text }}>{line.food ? foodName(line.food, language) : line.item.name.charAt(0).toUpperCase() + line.item.name.slice(1)}</AppText>
        {line.food && line.include && !open && <AppText>{[amountText, t.storages[line.storage]].filter(Boolean).join(' · ')}</AppText>}
        <AppText variant="caption" muted numberOfLines={2}>{line.item.raw}</AppText>
      </View>
      {line.food && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: line.include, disabled }} accessibilityLabel={t.include(foodName(line.food, language))} disabled={disabled} hitSlop={10}
        onPress={() => onChange(current => ({ ...current, include: !current.include, check: false }))}
        style={{ width: 44, height: 44, borderRadius: radii.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
          borderColor: line.include ? '#197443' : colors.border, backgroundColor: line.include ? '#197443' : 'transparent' }}>
        {line.include && <Icon name="check" color="#FFFFFF" size={20} />}
      </Pressable>}
    </View>
    {line.check && <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill, backgroundColor: colors.warningSurface }}>
      <AppText variant="caption" style={{ color: colors.warningText }}>{t.check}</AppText>
    </View>}
    {line.food && line.include && line.food.keeps && <ExpiryHint line={line} purchaseDay={purchaseDay} language={language} />}
    {line.food && line.include && <AppText variant="caption" muted>{have.length ? t.inKitchen(have.map(stock => `${Number(stock.quantity).toLocaleString(language)} ${t.units[stock.unit as keyof typeof t.units] ?? stock.unit}`).join(' + ')) : t.newFood}</AppText>}

    {open && <>
      <View style={{ direction: ar ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Button label="−" variant="secondary" disabled={disabled || !amountValid(line.amount)} onPress={() => adjust(-1)} />
        <View style={{ flex: 1 }}><FormField label={t.amount} value={line.amount} keyboardType="decimal-pad" editable={!disabled} onChangeText={value => onChange(current => ({ ...current, amount: value, check: false }))} /></View>
        <Button label="+" variant="secondary" disabled={disabled} onPress={() => adjust(1)} />
      </View>
      {missingAmount && <AppText variant="caption" style={{ color: colors.errorText }}>{t.amountMissing}</AppText>}
      <View style={uiStyles.wrap}>{RECEIPT_UNITS.map(unit => <Chip key={unit} label={t.units[unit]} selected={line.unit === unit} disabled={disabled} onPress={() => onChange(current => ({ ...current, unit }))} />)}</View>
      <AppText variant="caption" muted>{t.storage}</AppText>
      <View style={uiStyles.wrap}>{STORAGES.map(storage => <Chip key={storage} label={t.storages[storage]} selected={line.storage === storage} disabled={disabled} onPress={() => onChange(current => ({ ...current, storage }))} />)}</View>
    </>}

    {searching ? <FoodSearch initial={line.item.name} first={line.match} language={language} onPick={food => { onChange(current => withFood(current, food)); setSearching(false); }} onSkip={() => { onChange(current => withFood(current, null)); setSearching(false); }} onClose={() => setSearching(false)} />
      : <View style={uiStyles.wrap}>
        {line.food && line.include && !missingAmount && !line.check && <Button label={editing ? t.done : t.edit} variant="text" disabled={disabled} onPress={() => setEditing(value => !value)} />}
        <Button label={line.food ? t.changeFood : t.chooseFood} variant="text" disabled={disabled} onPress={() => setSearching(true)} />
      </View>}
  </Card>;
}

const todayDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** The probable expiry for the storage picked, from USDA FoodKeeper averages; it moves when storage changes. */
function ExpiryHint({ line, purchaseDay, language }: { line: ReviewLine; purchaseDay: string; language: Language }) {
  const t = receiptReviewCopy[language];
  const expiry = probableExpiry(line, purchaseDay);
  const text = expiry === 'ripens' ? t.ripens : expiry === null ? t.noShelfLife
    : t.keepsUntil(new Date(`${expiry.day}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' }), expiry.days);
  return <AppText variant="caption" muted>{text}</AppText>;
}

function FoodSearch({ initial, first, language, onPick, onSkip, onClose }: {
  initial: string; first: ReviewLine['match']; language: Language; onPick: (food: ReceiptFoodOption) => void; onSkip: () => void; onClose: () => void;
}) {
  const t = receiptReviewCopy[language];
  const [query, setQuery] = useState(initial);
  const [options, setOptions] = useState<ReceiptFoodOption[]>(() => [first.food, ...first.alternatives].filter((food): food is ReceiptFoodOption => !!food));
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const latest = useRef(0);
  const search = async () => {
    if (!query.trim()) return;
    const request = ++latest.current; // only the newest search may update the list
    setState('loading');
    try {
      const [match] = await matchReceiptItems([query.trim()]);
      if (request !== latest.current) return;
      setOptions([match?.food, ...(match?.alternatives ?? [])].filter((food): food is ReceiptFoodOption => !!food)); setState('idle');
    } catch { if (request === latest.current) setState('error'); }
  };
  return <View style={{ gap: spacing.sm }}>
    <FormField label={t.searchLabel} value={query} onChangeText={setQuery} returnKeyType="search" onSubmitEditing={() => { void search(); }} />
    <Button label={state === 'loading' ? t.searching : t.searchLabel} variant="secondary" disabled={state === 'loading' || !query.trim()} onPress={() => { void search(); }} />
    {state === 'error' && <AppText accessibilityRole="alert">{t.matchFailed}</AppText>}
    {state === 'idle' && options.length === 0 && <AppText muted>{t.noResults}</AppText>}
    <View style={uiStyles.wrap}>{options.map(food => <Chip key={food.foodId} label={foodName(food, language)} selected={false} onPress={() => onPick(food)} />)}</View>
    <View style={uiStyles.wrap}><Button label={t.notFoodSkip} variant="text" onPress={onSkip} /><Button label={t.close} variant="text" onPress={onClose} /></View>
  </View>;
}
