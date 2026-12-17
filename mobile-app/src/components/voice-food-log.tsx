import { useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, Chip, uiStyles } from '@/components/ui/core';
import { FormField } from '@/components/ui/form-field';
import { VoiceInput } from '@/components/voice-input';
import { amountValid, buildReview, withFood, type ReceiptFoodOption, type ReviewLine } from '@/domain/receipt-review';
import { parseSpokenItems } from '@/domain/spoken-items';
import { useLanguage } from '@/providers/language-provider';
import { feedback } from '@/services/feedback';
import { newFoodLog, submitFoodLog, type FoodLogInput } from '@/services/food-log';
import { matchReceiptItems } from '@/services/receipt-api';
import { spacing } from '@/theme/tokens';

const UNIT: Record<string, [string, string]> = { GRAM: ['g', 'جم'], KILOGRAM: ['kg', 'كجم'], MILLILITER: ['ml', 'مل'], LITER: ['L', 'لتر'], PIECE: ['pieces', 'قطعة'] };

/** "I had two eggs and a cup of yogurt": say it, check the foods and amounts, log them in one go. */
export function VoiceFoodLog({ onLogged }: { onLogged: () => void }) {
  const { language } = useLanguage(); const ar = language === 'ar'; const c = (en: string, a: string) => (ar ? a : en);
  const [lines, setLines] = useState<ReviewLine[]>([]); const [heard, setHeard] = useState('');
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const pending = useRef<FoodLogInput | null>(null);

  const editDraft = (text: string) => {
    setHeard(text); setLines([]); setMessage(''); pending.current = null;
  };
  const understand = async (text: string) => {
    setBusy(true); setMessage(''); setHeard(text); pending.current = null;
    try {
      const parse = parseSpokenItems(text);
      if (!parse.items.length) { setLines([]); setMessage(c("Remi didn't catch a food in that. Try again, naming each food.", 'لم يلتقط ريمي طعامًا. حاول مرة أخرى واذكر كل طعام.')); return; }
      setLines(buildReview(parse, await matchReceiptItems(parse.items.map(item => item.name))));
    } catch { setMessage(c('Remi could not check those foods. Try again.', 'تعذّر على ريمي التحقق من الأطعمة. حاول مرة أخرى.')); }
    finally { setBusy(false); }
  };
  const chosen = lines.filter(line => line.include && line.food);
  const ready = chosen.length > 0 && chosen.every(line => amountValid(line.amount));
  const log = async () => {
    setBusy(true); setMessage('');
    try {
      pending.current ??= newFoodLog(chosen.map(line => ({ foodId: line.food!.foodId, amount: String(Number(line.amount)), unit: line.unit })), heard);
      await submitFoodLog(pending.current);
      feedback.success(); setLines([]); setHeard(''); pending.current = null;
      setMessage(c(`Logged ${chosen.length === 1 ? '1 food' : `${chosen.length} foods`}.`, `سُجّل ${chosen.length} من الأطعمة.`));
      onLogged();
    } catch { setMessage(c('That was not logged. Check your connection and try again.', 'لم يُسجَّل. تحقّق من الاتصال وحاول مرة أخرى.')); }
    finally { setBusy(false); }
  };
  // Another food means another amount: what was said, read for that food (pieces vs grams), as on receipts.
  const choose = (key: string, food: ReceiptFoodOption) => { pending.current = null; setLines(all => all.map(line => (line.key === key ? withFood(line, food) : line))); };
  const update = (key: string, change: Partial<ReviewLine>) => { pending.current = null; setLines(all => all.map(line => (line.key === key ? { ...line, ...change } : line))); };

  return <View style={{ gap: spacing.md }}>
    <VoiceInput prompt={c('Say what you ate', 'قل ما أكلته')} disabled={busy} onResult={editDraft}
      example={c('For example: "two eggs, a slice of bread and 200 grams of yogurt"', 'مثال: «بيضتين ورغيف عيش و٢٠٠ جرام زبادي»')} />
    <FormField label={c('What you ate', 'ما أكلته')} value={heard} onChangeText={editDraft} multiline editable={!busy} />
    {!lines.length && <Button label={c('Review foods', 'مراجعة الأطعمة')} disabled={busy || !heard.trim()} onPress={() => { void understand(heard.trim()); }} />}
    {lines.map(line => <View key={line.key} style={{ gap: spacing.xs }}>
      <View style={uiStyles.wrap}>
        <Chip label={line.food ? (ar && line.food.arabicName ? line.food.arabicName : line.food.name) : `${line.item.name} · ${c('no match', 'لا تطابق')}`}
          selected={line.include} disabled={!line.food || busy} onPress={() => update(line.key, { include: !line.include })} />
        {line.match.alternatives.slice(0, 2).map(option => <Chip key={option.foodId} label={ar && option.arabicName ? option.arabicName : option.name} selected={false} disabled={busy}
          onPress={() => choose(line.key, option)} />)}
      </View>
      {line.include && line.food && <FormField label={c(`Amount (${UNIT[line.unit]?.[0] ?? line.unit})`, `الكمية (${UNIT[line.unit]?.[1] ?? line.unit})`)} value={line.amount} keyboardType="decimal-pad"
        onChangeText={amount => update(line.key, { amount })} />}
    </View>)}
    {lines.length > 0 && <Button label={busy ? c('Logging…', 'جارٍ التسجيل…') : c(`Log ${chosen.length === 1 ? '1 food' : `${chosen.length} foods`}`, `سجّل ${chosen.length} من الأطعمة`)} disabled={busy || !ready} onPress={() => { void log(); }} />}
    {message !== '' && <AppText accessibilityLiveRegion="polite">{message}</AppText>}
  </View>;
}
