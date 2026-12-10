import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, Card, Chip, uiStyles } from '@/components/ui/core';
import { FieldGroup, FormField } from '@/components/ui/form-field';
import { DeleteBodyData } from '@/components/delete-body-data';
import { HideNutritionNumbers } from '@/components/hide-nutrition-numbers';
import { forgetNutritionGoal } from '@/components/nutrition-panel';
import {
  ACTIVITY_LEVELS, EATING_PLAN_PRESETS, SEX_OPTIONS, birthYearRange, stepFromError, stepFromPreview,
  type BodyForm, type EatingPlanInput, type EatingPlanPreset, type ManualForm, type PlanStep,
} from '@/domain/eating-plan';
import {
  bodyFormFromProfile, changedBodyFields, figuresFor, initialPlanForm, formatFigure, issuesOf, planRequest, presetForGoal, type FieldIssues, type PlanMode,
} from '@/domain/eating-plan-flow';
import { eatingPlanMessages, issueMessage, missingFieldsMessage } from '@/i18n/eating-plan';
import { useLanguage } from '@/providers/language-provider';
import { loadEatingPlanState, previewEatingPlan, recordBodyDataConsent, saveEatingPlan } from '@/services/eating-plan-api';
import { kitchenRequest } from '@/services/kitchen-api';
import { useRemyTheme } from '@/theme/provider';
import { ConnectedScreen, DataNotice, Feedback, useAction, useKitchenData, useKitchenIdentity } from './connected-ui';

/** Eating plan: choose a preset, preview the daily targets, then save. Driven by the preview's answer (see domain/eating-plan). */
export default function EatingPlanScreen() { const identity = useKitchenIdentity(); return <EatingPlanContent key={identity} />; }

/** The step shown, with the input that produced a READY preview, so Save sends exactly what was previewed. */
type Shown = { step: PlanStep; input: EatingPlanInput | null } | null;

function EatingPlanContent() {
  const { language } = useLanguage(); const t = eatingPlanMessages[language];
  const { colors } = useRemyTheme();
  const state = useKitchenData(() => loadEatingPlanState(kitchenRequest));
  const action = useAction();
  const [chosenPreset, setChosenPreset] = useState<EatingPlanPreset | null>(null);
  const [chosenMode, setMode] = useState<PlanMode | null>(null);
  const [editedBody, setEditedBody] = useState<BodyForm | null>(null);
  const [editedManual, setManual] = useState<ManualForm | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [confirmedAdult, setConfirmedAdult] = useState(false);
  const [shown, setShown] = useState<Shown>(null);
  const [issues, setIssues] = useState<FieldIssues>({});
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const data = state.data;
  const preset = chosenPreset ?? presetForGoal(data?.goal?.goalType);
  // A saved plan with typed-in targets opens in manual mode with those targets.
  const initial = initialPlanForm(data?.goal ?? null);
  const mode = chosenMode ?? initial.mode;
  const manual = editedManual ?? initial.manual;
  const consented = consentGiven || !!data?.bodyDataConsented;
  // Saved body data is only shown once consent is on record.
  const body = editedBody ?? (consented ? bodyFormFromProfile(data?.profile ?? null) : bodyFormFromProfile(null));
  const years = birthYearRange(new Date().getFullYear());
  const step = shown?.step ?? null;
  const busy = action.busy || deleting;

  /** Any change to the plan or the form hides the last answer: preview again before saving. */
  const changed = () => { setShown(null); setSaved(false); action.clear(); };
  const choosePreset = (next: EatingPlanPreset) => { setChosenPreset(next); changed(); };
  const chooseMode = (next: PlanMode) => { setMode(next); setIssues({}); changed(); };
  const editBody = (patch: Partial<BodyForm>) => { setEditedBody({ ...body, ...patch }); setIssues({}); changed(); };
  const editManual = (patch: Partial<ManualForm>) => { setManual({ ...manual, ...patch }); setIssues({}); changed(); };

  /** Checks the form on the device, then asks the backend what this plan would be. */
  const preview = async (options: { adult?: boolean; consent?: boolean } = {}) => {
    // Only fields that differ from the saved profile are sent; the rest keep their saved value.
    const request = planRequest(mode, preset, { body: changedBodyFields(body, data?.profile ?? null), manual }, {
      consented: options.consent ?? consented, confirmedAdult: options.adult ?? confirmedAdult, localYear: new Date().getFullYear(),
    });
    setIssues(issuesOf(request)); setSaved(false);
    if (!request.ok) { setShown(null); return; }
    try { setShown({ step: stepFromPreview(await previewEatingPlan(kitchenRequest, request.input)), input: request.input }); }
    catch (error) { setShown({ step: stepFromError(error), input: null }); }
  };

  /** Saves the previewed plan once; a refusal shows its step and keeps the form. */
  const save = async () => {
    if (step?.kind !== 'READY' || !shown?.input || saved) return null;
    try { await saveEatingPlan(kitchenRequest, shown.input); }
    catch (error) { setShown({ step: stepFromError(error), input: null }); return null; }
    setSaved(true); forgetNutritionGoal(); void state.reload();
    return t.actions.saved;
  };

  const confirmAdult = async () => { setConfirmedAdult(true); await preview({ adult: true }); };
  const agree = async () => {
    try { await recordBodyDataConsent(kitchenRequest); }
    catch (error) { setShown({ step: stepFromError(error), input: null }); return; }
    setConsentGiven(true); setMode('calculate');
    await preview({ consent: true });
  };
  const toManual = () => { setMode('manual'); setIssues({}); setShown(null); };
  /** After deleting body data: forget the local form and consent, reload, and ask for consent again (an adults-only answer stays). */
  const afterDeletion = async () => {
    setConsentGiven(false); setEditedBody(null); setIssues({}); setSaved(false); setMode('calculate'); action.clear();
    await state.reload();
    setShown(current => current?.step.kind === 'ADULTS_ONLY' ? current : { step: { kind: 'CONSENT' }, input: null });
  };

  const run = (task: () => Promise<unknown>) => { void action.run(task, result => typeof result === 'string' ? result : null); };
  const issueText = (field: keyof FieldIssues) => { const issue = issues[field]; return issue ? issueMessage(t, issue, years) : undefined; };
  const blocked = step?.kind === 'ADULTS_ONLY';
  const formLocked = busy || step?.kind === 'CONFIRM_ADULT' || step?.kind === 'CONSENT';

  return <ConnectedScreen title={t.title}>
    <DataNotice {...state} />
    {data && <>
      <AppText muted>{t.intro}</AppText>

      {blocked ? <Card><AppText accessibilityRole="alert">{t.adultsOnly}</AppText></Card> : <>
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {EATING_PLAN_PRESETS.map(key => <View key={key} style={{ gap: 4 }}>
            <Chip label={t.presets[key].name} selected={preset === key} disabled={formLocked} onPress={() => choosePreset(key)} />
            {preset === key ? <AppText variant="caption" muted>{t.presets[key].description}</AppText> : null}
          </View>)}
        </View>

        <View style={uiStyles.wrap}>{(['calculate', 'manual'] as const).map(key =>
          <Chip key={key} label={t.modes[key]} selected={mode === key} disabled={formLocked} onPress={() => chooseMode(key)} />)}</View>

        {mode === 'calculate' ? consented && <Card style={{ gap: 12 }}>
          <FormField label={t.fields.weightKg} value={body.weightKg} editable={!formLocked} keyboardType="decimal-pad" inputDirection="ltr"
            error={issueText('weightKg')} onChangeText={weightKg => editBody({ weightKg })} />
          <FormField label={t.fields.heightCm} value={body.heightCm} editable={!formLocked} keyboardType="decimal-pad" inputDirection="ltr"
            error={issueText('heightCm')} onChangeText={heightCm => editBody({ heightCm })} />
          <FormField label={t.fields.birthYear} value={body.birthYear} editable={!formLocked} keyboardType="number-pad" inputDirection="ltr"
            error={issueText('birthYear')} onChangeText={birthYear => editBody({ birthYear })} />
          <FieldGroup label={t.fields.sex}>
            <View style={uiStyles.wrap}>{SEX_OPTIONS.map(key => <Chip key={key} label={t.sex[key]} selected={body.sex === key} disabled={formLocked} onPress={() => editBody({ sex: key })} />)}</View>
          </FieldGroup>
          <FieldGroup label={t.fields.activityLevel}>
            <View style={uiStyles.wrap}>{ACTIVITY_LEVELS.map(key => <Chip key={key} label={t.activity[key]} selected={body.activityLevel === key} disabled={formLocked} onPress={() => editBody({ activityLevel: key })} />)}</View>
          </FieldGroup>
        </Card> : <Card style={{ gap: 12 }}>
          <FormField label={t.calorieTargetLabel} value={manual.calorieTarget} editable={!formLocked} keyboardType="number-pad" inputDirection="ltr"
            error={issueText('calorieTarget')} onChangeText={calorieTarget => editManual({ calorieTarget })} />
          <FormField label={t.proteinTargetLabel} value={manual.proteinTargetG} editable={!formLocked} keyboardType="number-pad" inputDirection="ltr"
            error={issueText('proteinTargetG')} onChangeText={proteinTargetG => editManual({ proteinTargetG })} />
          {issues.form ? <AppText accessibilityRole="alert" variant="caption" style={{ color: colors.errorText }}>{issueText('form')}</AppText> : null}
        </Card>}

        {step && <StepCard step={step} t={t} language={language} busy={busy}
          onConfirmAdult={() => run(confirmAdult)} onAgree={() => run(agree)} onManual={toManual} onCancel={() => setShown(null)} />}

        {step?.kind === 'READY' && !saved
          ? <Button label={t.actions.save} disabled={busy} onPress={() => run(save)} />
          : step?.kind !== 'CONFIRM_ADULT' && step?.kind !== 'CONSENT' && <Button label={t.actions.preview} variant={saved ? 'secondary' : 'primary'} disabled={busy} onPress={() => run(preview)} />}
        <Feedback message={action.message} />
      </>}

      {/* Hides the numbers shown against targets in Nutrition and recipes; rings and progress stay. */}
      <HideNutritionNumbers saved={!!data.preferences?.hideNutritionNumbers} disabled={busy} />

      {/* Only with consent on record; the confirmation card says what is erased before anything is sent. */}
      <DeleteBodyData available={consented} disabled={action.busy} onRunning={setDeleting} onDeleted={afterDeletion} />
    </>}
  </ConnectedScreen>;
}

function StepCard({ step, t, language, busy, onConfirmAdult, onAgree, onManual, onCancel }: {
  step: PlanStep; t: (typeof eatingPlanMessages)['en']; language: 'en' | 'ar'; busy: boolean;
  onConfirmAdult: () => void; onAgree: () => void; onManual: () => void; onCancel: () => void;
}) {
  const alert = (text: string) => <AppText accessibilityRole="alert" accessibilityLiveRegion="polite">{text}</AppText>;
  const manualButton = <Button label={t.actions.enterManually} variant="secondary" disabled={busy} onPress={onManual} />;
  switch (step.kind) {
    case 'READY': return <Card style={{ gap: 8 }}>
      {figuresFor(step.preview).map(row => <View key={row.key} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <AppText>{t.figures[row.key]}</AppText>
        <AppText style={{ fontWeight: '600' }}>{`${formatFigure(row.value, language)} ${row.unit === 'kcal' ? t.figures.kcal : t.figures.grams}`}</AppText>
      </View>)}
      <AppText variant="caption" muted>{t.disclaimer}</AppText>
    </Card>;
    case 'CONFIRM_ADULT': return <Card style={{ gap: 8 }}>
      <AppText accessibilityRole="header" style={{ fontWeight: '600' }}>{t.confirmAdult.title}</AppText>
      <AppText muted>{t.confirmAdult.body}</AppText>
      <Button label={t.actions.confirmAdult} disabled={busy} onPress={onConfirmAdult} />
      <Button label={t.actions.cancel} variant="text" disabled={busy} onPress={onCancel} />
    </Card>;
    case 'CONSENT': return <Card style={{ gap: 8 }}>
      <AppText accessibilityRole="header" style={{ fontWeight: '600' }}>{t.consent.title}</AppText>
      <AppText muted>{t.consent.body}</AppText>
      <Button label={t.actions.agree} disabled={busy} onPress={onAgree} />
      <Button label={t.actions.skipToManual} variant="text" disabled={busy} onPress={onManual} />
    </Card>;
    case 'BODY_FIELDS': return <Card style={{ gap: 8 }}>{alert(missingFieldsMessage(t, step.missing))}{manualButton}</Card>;
    case 'MANUAL': return <Card style={{ gap: 8 }}>{alert(t.manual[step.reason])}{manualButton}</Card>;
    case 'BELOW_FLOOR': return <Card>{alert(t.belowFloor)}</Card>;
    case 'INVALID': return <Card>{alert(t.invalid)}</Card>;
    case 'ADULTS_ONLY': return <Card>{alert(t.adultsOnly)}</Card>;
    default: return <Card>{alert(t.error)}</Card>;
  }
}
