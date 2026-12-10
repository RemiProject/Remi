import { useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, Card } from '@/components/ui/core';
import { forgetNutritionGoal } from '@/components/nutrition-panel';
import { deletionAfter, mayDelete, type DeletionEvent, type DeletionPhase } from '@/domain/body-data-deletion';
import { eatingPlanMessages } from '@/i18n/eating-plan';
import { useLanguage } from '@/providers/language-provider';
import { deleteBodyData } from '@/services/eating-plan-api';
import { kitchenRequest } from '@/services/kitchen-api';
import { useRemyTheme } from '@/theme/provider';

/**
 * "Delete my body data", used on the eating-plan screen and in Privacy & account. The request is sent only from the
 * confirmation card, at most once at a time; the card says exactly what is erased. No system alert dialogs.
 */
export function DeleteBodyData({ available = true, disabled = false, onRunning, onDeleted }: {
  /** Shows the action; when false only a result message (if any) stays visible. */
  available?: boolean;
  /** Another request on the same screen is running. */
  disabled?: boolean;
  onRunning?: (running: boolean) => void;
  /** Runs after a successful deletion, e.g. to reload the screen's data. */
  onDeleted?: () => Promise<void> | void;
}) {
  const { language } = useLanguage(); const all = eatingPlanMessages[language]; const t = all.deleteBodyData;
  const { colors } = useRemyTheme();
  const [phase, setPhase] = useState<DeletionPhase>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const sending = useRef(false);
  const current = useRef<DeletionPhase>('idle');
  const phaseNow = (): DeletionPhase => current.current;
  const move = (event: DeletionEvent) => { current.current = deletionAfter(current.current, event); setPhase(current.current); };

  const confirm = async () => {
    if (!mayDelete(current.current) || sending.current) return;
    sending.current = true; move('confirm'); setMessage(null); onRunning?.(true);
    try {
      await deleteBodyData(kitchenRequest);
      forgetNutritionGoal();
      move('succeeded'); setMessage(t.done);
      await onDeleted?.();
    } catch {
      if (phaseNow() === 'deleting') { move('failed'); setMessage(t.failed); }
    } finally { sending.current = false; onRunning?.(false); }
  };

  const deleting = phase === 'deleting';
  const result = message ? <AppText accessibilityRole="alert" accessibilityLiveRegion="polite"
    style={phase === 'confirming' ? { color: colors.errorText } : undefined}>{message}</AppText> : null;
  if (!available && phase !== 'confirming' && phase !== 'deleting') return result;

  return <Card style={{ gap: 8 }}>
    <AppText variant="heading">{t.heading}</AppText>
    {phase === 'confirming' || deleting ? <View style={{ gap: 8 }}>
      <AppText accessibilityRole="header" style={{ fontWeight: '600', color: colors.destructive }}>{t.title}</AppText>
      <AppText muted>{t.body}</AppText>
      {result}
      <Button label={deleting ? t.deleting : t.confirm} variant="destructive" disabled={deleting || disabled} onPress={() => { void confirm(); }} />
      <Button label={all.actions.cancel} variant="neutral" disabled={deleting} onPress={() => { move('cancel'); setMessage(null); }} />
    </View> : <>
      <AppText muted>{t.intro}</AppText>
      {result}
      {available && <Button label={t.action} variant="dangerText" disabled={disabled} onPress={() => { move('ask'); setMessage(null); }} />}
    </>}
  </Card>;
}
