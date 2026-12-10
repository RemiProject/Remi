import { useRef, useState } from 'react';
import { Switch, View } from 'react-native';
import { AppText, Card } from '@/components/ui/core';
import { forgetNutritionGoal } from '@/components/nutrition-panel';
import { eatingPlanMessages } from '@/i18n/eating-plan';
import { useLanguage } from '@/providers/language-provider';
import { setHideNutritionNumbers } from '@/services/eating-plan-api';
import { kitchenRequest } from '@/services/kitchen-api';
import { useRemyTheme } from '@/theme/provider';

/**
 * "Hide nutrition numbers" on the eating-plan screen. Nutrition and recipes then show rings and progress without the
 * calorie and gram numbers shown against targets; the food diary keeps what the person logged. One request at a time;
 * on failure the switch goes back and says so.
 */
export function HideNutritionNumbers({ saved, disabled = false }: { saved: boolean; disabled?: boolean }) {
  const { language } = useLanguage(); const t = eatingPlanMessages[language].hideNumbers;
  const { colors } = useRemyTheme();
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const value = chosen ?? saved;

  const change = async (next: boolean) => {
    if (lock.current) return;
    lock.current = true; setSending(true); setFailed(false); setChosen(next);
    try {
      setChosen(await setHideNutritionNumbers(kitchenRequest, next));
      // The recipe panel caches the goal and this preference: read them again next time.
      forgetNutritionGoal();
    } catch {
      setChosen(!next); setFailed(true);
    } finally { lock.current = false; setSending(false); }
  };

  return <Card style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <AppText variant="label" style={{ flex: 1 }}>{t.label}</AppText>
      <Switch value={value} disabled={disabled || sending} accessibilityLabel={t.label} accessibilityHint={t.hint} style={{ direction: 'ltr' }}
        trackColor={{ true: colors.primary, false: colors.surfaceMuted }} onValueChange={next => { void change(next); }} />
    </View>
    <AppText variant="caption" muted>{t.hint}</AppText>
    {failed ? <AppText accessibilityRole="alert" variant="caption" style={{ color: colors.errorText }}>{t.failed}</AppText> : null}
  </Card>;
}
