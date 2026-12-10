import type { ActivityLevel, BodyField, EatingPlanPreset, FieldIssue, ManualReason, Sex } from '../domain/eating-plan';
import type { PlanFitCaution, PlanFitReason } from '../domain/plan-fit';

/** Arabic copy writes numbers with Arabic-Indic digits (٠-٩). */
export function arabicDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, digit => String.fromCharCode(0x0660 + Number(digit)));
}

/** Copy for the eating-plan screen. Arabic is Modern Standard Arabic; the brand is Remi / ريمي. */
export interface EatingPlanCopy {
  title: string; intro: string; disclaimer: string;
  presets: Record<EatingPlanPreset, { name: string; description: string }>;
  fields: Record<BodyField, string>;
  sex: Record<Sex, string>;
  activity: Record<ActivityLevel, string>;
  calorieTargetLabel: string; proteinTargetLabel: string;
  modes: { calculate: string; manual: string };
  figures: { calorieTarget: string; proteinTargetG: string; fiberTargetG: string; needsKcal: string; kcal: string; grams: string };
  actions: { preview: string; save: string; saved: string; agree: string; skipToManual: string; enterManually: string; confirmAdult: string; cancel: string };
  confirmAdult: { title: string; body: string };
  consent: { title: string; body: string };
  adultsOnly: string;
  belowFloor: string;
  missingFields: (fields: string) => string;
  manual: Record<ManualReason, string>;
  invalid: string;
  error: string;
  issues: Record<Exclude<FieldIssue, 'BIRTH_YEAR_RANGE'>, string> & { BIRTH_YEAR_RANGE: (min: number, max: number) => string };
  listSeparator: string;
  /** Entry points from the Nutrition tab's Energy card. */
  entry: { choose: string; change: string; noGoal: string };
  /** Deleting body data, on this screen and in Privacy & account. */
  /** The "hide nutrition numbers" switch on this screen, and what Nutrition and recipes show instead of numbers. */
  /** The "Your plan" card on the Nutrition Today view. */
  planCard: { eyebrow: string; yourTargets: string; notSet: string; change: string; chooseTitle: string; chooseBody: string; chooseAction: string };
  hideNumbers: { label: string; hint: string; failed: string };
  hidden: { ringClosed: string; ringOpen: string; towardGoal: string; goal: string; recipeShare: string };
  /** Why a suggested recipe fits the plan: one short line on suggestion cards. */
  planFit: { reasons: Record<PlanFitReason, string>; cautions: Record<PlanFitCaution, string> };
  deleteBodyData: { heading: string; intro: string; action: string; title: string; body: string; confirm: string; deleting: string; done: string; failed: string };
}

const en: EatingPlanCopy = {
  title: 'Eating plan',
  intro: 'Choose a plan, preview your daily targets, then save it.',
  disclaimer: 'These figures are estimates from a standard formula, not medical advice.',
  presets: {
    BALANCED: { name: 'Balanced', description: 'Keeps to your current energy needs.' },
    MUSCLE_GAIN: { name: 'Muscle gain', description: 'Adds 250 kcal a day above your needs, with more protein.' },
    WEIGHT_LOSS: { name: 'Weight loss', description: '300 to 500 kcal a day below your needs, never under 1,200 kcal.' },
  },
  fields: { weightKg: 'Weight (kg)', heightCm: 'Height (cm)', birthYear: 'Birth year', sex: 'Sex', activityLevel: 'Activity level' },
  sex: { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other', PREFER_NOT_TO_SAY: 'Prefer not to say' },
  activity: { SEDENTARY: 'Mostly sitting', LIGHT: 'Lightly active', MODERATE: 'Moderately active', ACTIVE: 'Active', VERY_ACTIVE: 'Very active' },
  modes: { calculate: 'Calculate from my body data', manual: 'Enter targets myself' },
  calorieTargetLabel: 'Daily calorie target',
  proteinTargetLabel: 'Daily protein target, g',
  figures: { calorieTarget: 'Daily calories', proteinTargetG: 'Protein', fiberTargetG: 'Fibre', needsKcal: 'Estimated needs', kcal: 'kcal', grams: 'g' },
  actions: {
    preview: 'Preview targets', save: 'Save plan', saved: 'Plan saved.', agree: 'I agree', skipToManual: 'Skip and enter targets myself',
    enterManually: 'Enter targets myself', confirmAdult: 'I am 18 or older', cancel: 'Cancel',
  },
  confirmAdult: {
    title: 'Confirm you are 18 or older',
    body: 'Eating plans are for adults only. Remi will remember this confirmation for your account, so you will not be asked again.',
  },
  consent: {
    title: 'Use your body data?',
    body: 'Remi can calculate your targets from your height, weight, birth year, sex and activity level. To do this, Remi needs your permission to store this body data and your weight history. It is used only for your own figures and eating plans. This is optional: you can skip it and enter your targets yourself, and you can delete this data later.',
  },
  adultsOnly: 'Eating plans are available to adults only, so they cannot be set for this account yet.',
  belowFloor: 'Weight loss needs at least 1,200 kcal a day, so this plan is not available with these values. Choose Balanced, or enter a target of at least 1,200 kcal.',
  missingFields: fields => `Add the missing details to calculate your targets: ${fields}.`,
  manual: {
    SEX_NOT_SPECIFIED: 'The formula Remi uses needs sex recorded as male or female. You can enter your targets yourself instead.',
    IMPLAUSIBLE_RESULT: 'These values give a result Remi cannot use for targets. Check them, or enter your targets yourself.',
    CALCULATION_ADULTS_ONLY: 'The calculation is for adults only. You can enter your targets yourself instead.',
  },
  invalid: 'Some values are not valid. Check them and try again.',
  error: 'Could not prepare this plan. Try again.',
  issues: {
    WEIGHT_RANGE: 'Enter a weight from 10 to 500 kg, with up to 2 decimal places.',
    HEIGHT_RANGE: 'Enter a height from 50 to 260 cm, with up to 1 decimal place.',
    BIRTH_YEAR_RANGE: (min, max) => `Enter a birth year from ${min} to ${max}.`,
    TARGET_REQUIRED: 'Enter a calorie or protein target.',
    CALORIE_RANGE: 'Enter a whole number of calories from 500 to 20,000.',
    PROTEIN_RANGE: 'Enter a whole number of grams of protein from 1 to 1,000.',
    BELOW_CALORIE_FLOOR: 'For weight loss, the daily calorie target must be at least 1,200 kcal.',
  },
  listSeparator: ', ',
  entry: { choose: 'Choose an eating plan', change: 'Change plan', noGoal: 'No calorie goal yet.' },
  planCard: {
    eyebrow: 'Your plan', yourTargets: 'Your targets', notSet: 'Not set', change: 'Change',
    chooseTitle: 'Choose an eating plan',
    chooseBody: 'Balanced, Muscle gain or Weight loss: daily calorie, protein and fibre targets that suit you.',
    chooseAction: 'See the plans',
  },
  hideNumbers: {
    label: 'Hide nutrition numbers',
    hint: 'Rings and progress stay. The calorie and gram numbers shown against your targets are hidden; your food diary is unchanged.',
    failed: 'Could not change this setting. Try again.',
  },
  planFit: {
    reasons: { HIGH_PROTEIN: 'High protein', FITS_MEAL: 'Fits your meal', HIGH_FIBRE: 'High fibre', LIGHT: 'Light' },
    cautions: { LARGE_PORTION: 'Large portion', LOW_PROTEIN: 'Low protein' },
  },
  hidden: { ringClosed: 'Ring closed', ringOpen: 'In progress', towardGoal: 'Toward your daily goal', goal: 'Goal', recipeShare: 'Share of your daily calorie goal' },
  deleteBodyData: {
    heading: 'Body data',
    intro: 'Erase the body data Remi uses for eating plans. Your daily targets stay.',
    action: 'Delete my body data',
    title: 'Delete your body data?',
    body: 'Remi will erase your height, weight, birth year, sex, activity level, weight history and target weight, and your consent to store body data. Your daily calorie and protein targets stay, as targets you typed in. This cannot be undone.',
    confirm: 'Delete body data',
    deleting: 'Deleting…',
    done: 'Your body data was deleted. Your daily targets are kept.',
    failed: 'Could not delete your body data. Try again.',
  },
};

const ar: EatingPlanCopy = {
  title: 'خطة التغذية',
  intro: 'اختر خطة، واطّلع على أهدافك اليومية، ثم احفظها.',
  disclaimer: 'هذه الأرقام تقديرات مبنية على معادلة قياسية، وليست نصيحة طبية.',
  presets: {
    BALANCED: { name: 'متوازنة', description: 'تحافظ على احتياجك الحالي من الطاقة.' },
    MUSCLE_GAIN: { name: 'بناء العضلات', description: 'تضيف ٢٥٠ سعرة يوميًا فوق احتياجك، مع بروتين أكثر.' },
    WEIGHT_LOSS: { name: 'إنقاص الوزن', description: 'أقل من احتياجك بـ٣٠٠ إلى ٥٠٠ سعرة يوميًا، دون أن يقل الهدف عن ١٢٠٠ سعرة.' },
  },
  fields: { weightKg: 'الوزن (كجم)', heightCm: 'الطول (سم)', birthYear: 'سنة الميلاد', sex: 'الجنس', activityLevel: 'مستوى النشاط' },
  sex: { MALE: 'ذكر', FEMALE: 'أنثى', OTHER: 'آخر', PREFER_NOT_TO_SAY: 'أفضّل عدم الإجابة' },
  activity: { SEDENTARY: 'الجلوس معظم الوقت', LIGHT: 'نشاط خفيف', MODERATE: 'نشاط معتدل', ACTIVE: 'نشيط', VERY_ACTIVE: 'نشيط جدًا' },
  modes: { calculate: 'الحساب من بيانات جسمي', manual: 'إدخال الأهداف بنفسي' },
  calorieTargetLabel: 'هدف السعرات اليومي',
  proteinTargetLabel: 'هدف البروتين اليومي، جم',
  figures: { calorieTarget: 'السعرات اليومية', proteinTargetG: 'البروتين', fiberTargetG: 'الألياف', needsKcal: 'الاحتياج المقدّر', kcal: 'سعرة', grams: 'جم' },
  actions: {
    preview: 'معاينة الأهداف', save: 'حفظ الخطة', saved: 'حُفظت الخطة.', agree: 'أوافق', skipToManual: 'التخطي وإدخال الأهداف بنفسي',
    enterManually: 'إدخال الأهداف بنفسي', confirmAdult: 'عمري ١٨ عامًا أو أكثر', cancel: 'إلغاء',
  },
  confirmAdult: {
    title: 'تأكيد أن عمرك ١٨ عامًا أو أكثر',
    body: 'خطط التغذية مخصّصة للبالغين فقط. سيحفظ ريمي هذا التأكيد في حسابك، فلن يُطلب منك مرة أخرى.',
  },
  consent: {
    title: 'هل تريد استخدام بيانات جسمك؟',
    body: 'يستطيع ريمي حساب أهدافك من طولك ووزنك وسنة ميلادك وجنسك ومستوى نشاطك. ولذلك يحتاج ريمي إلى إذنك بتخزين بيانات الجسم هذه وسجل وزنك. تُستخدم هذه البيانات لعرض أرقامك وخطط التغذية الخاصة بك فقط. الموافقة اختيارية: يمكنك التخطي وإدخال أهدافك بنفسك، ويمكنك حذف هذه البيانات لاحقًا.',
  },
  adultsOnly: 'خطط التغذية متاحة للبالغين فقط، لذا لا يمكن تحديدها لهذا الحساب حاليًا.',
  belowFloor: 'يتطلب إنقاص الوزن ١٢٠٠ سعرة يوميًا على الأقل، لذا فهذه الخطة غير متاحة بهذه القيم. اختر الخطة المتوازنة، أو أدخل هدفًا لا يقل عن ١٢٠٠ سعرة.',
  missingFields: fields => `أضف البيانات الناقصة لحساب أهدافك: ${fields}.`,
  manual: {
    SEX_NOT_SPECIFIED: 'المعادلة التي يستخدمها ريمي تتطلب تحديد الجنس ذكرًا أو أنثى. يمكنك إدخال أهدافك بنفسك بدلًا من ذلك.',
    IMPLAUSIBLE_RESULT: 'تعطي هذه القيم نتيجة لا يستطيع ريمي استخدامها لتحديد الأهداف. تحقّق منها، أو أدخل أهدافك بنفسك.',
    CALCULATION_ADULTS_ONLY: 'الحساب مخصّص للبالغين فقط. يمكنك إدخال أهدافك بنفسك بدلًا من ذلك.',
  },
  invalid: 'بعض القيم غير صالحة. يُرجى التحقق منها والمحاولة مرة أخرى.',
  error: 'تعذّر إعداد هذه الخطة. يُرجى المحاولة مرة أخرى.',
  issues: {
    WEIGHT_RANGE: 'أدخل وزنًا بين ١٠ و٥٠٠ كجم، بمنزلتين عشريتين على الأكثر.',
    HEIGHT_RANGE: 'أدخل طولًا بين ٥٠ و٢٦٠ سم، بمنزلة عشرية واحدة على الأكثر.',
    BIRTH_YEAR_RANGE: (min, max) => `أدخل سنة ميلاد بين ${arabicDigits(min)} و${arabicDigits(max)}.`,
    TARGET_REQUIRED: 'أدخل هدفًا للسعرات أو البروتين.',
    CALORIE_RANGE: 'أدخل عددًا صحيحًا من السعرات بين ٥٠٠ و٢٠٠٠٠.',
    PROTEIN_RANGE: 'أدخل عددًا صحيحًا من جرامات البروتين بين ١ و١٠٠٠.',
    BELOW_CALORIE_FLOOR: 'لإنقاص الوزن، يجب ألا يقل هدف السعرات اليومي عن ١٢٠٠ سعرة حرارية.',
  },
  listSeparator: '، ',
  entry: { choose: 'اختر خطة تغذية', change: 'تغيير الخطة', noGoal: 'لا يوجد هدف للسعرات بعد.' },
  planCard: {
    eyebrow: 'خطتك', yourTargets: 'أهدافك', notSet: 'غير محدد', change: 'تغيير',
    chooseTitle: 'اختر خطة تغذية',
    chooseBody: 'متوازنة أو بناء العضلات أو إنقاص الوزن: أهداف يومية للسعرات والبروتين والألياف تناسبك.',
    chooseAction: 'اطّلع على الخطط',
  },
  hideNumbers: {
    label: 'إخفاء أرقام التغذية',
    hint: 'تبقى الحلقات ومؤشرات التقدّم. تُخفى أرقام السعرات والجرامات المعروضة مقارنةً بأهدافك، ولا يتغيّر سجل طعامك.',
    failed: 'تعذّر تغيير هذا الإعداد. يُرجى المحاولة مرة أخرى.',
  },
  planFit: {
    reasons: { HIGH_PROTEIN: 'بروتين عالٍ', FITS_MEAL: 'تناسب وجبتك', HIGH_FIBRE: 'ألياف عالية', LIGHT: 'خفيفة' },
    cautions: { LARGE_PORTION: 'حصة كبيرة', LOW_PROTEIN: 'بروتين منخفض' },
  },
  hidden: { ringClosed: 'اكتملت الحلقة', ringOpen: 'قيد التقدّم', towardGoal: 'نحو هدفك اليومي', goal: 'الهدف', recipeShare: 'نسبة من هدف السعرات اليومي' },
  deleteBodyData: {
    heading: 'بيانات الجسم',
    intro: 'احذف بيانات الجسم التي يستخدمها ريمي لخطط التغذية. تبقى أهدافك اليومية كما هي.',
    action: 'حذف بيانات جسمي',
    title: 'هل تريد حذف بيانات جسمك؟',
    body: 'سيحذف ريمي طولك ووزنك وسنة ميلادك وجنسك ومستوى نشاطك وسجل وزنك ووزنك المستهدف، وموافقتك على تخزين بيانات الجسم. وتبقى أهدافك اليومية من السعرات والبروتين بوصفها أهدافًا أدخلتها بنفسك. لا يمكن التراجع عن ذلك.',
    confirm: 'حذف بيانات الجسم',
    deleting: 'جارٍ الحذف…',
    done: 'حُذفت بيانات جسمك، وبقيت أهدافك اليومية كما هي.',
    failed: 'تعذّر حذف بيانات جسمك. يُرجى المحاولة مرة أخرى.',
  },
};

export const eatingPlanMessages: Readonly<Record<'en' | 'ar', EatingPlanCopy>> = { en, ar };

/** The message for a field issue, filling in the birth-year range. */
export function issueMessage(copy: EatingPlanCopy, issue: FieldIssue, birthYears: { min: number; max: number }): string {
  if (issue === 'BIRTH_YEAR_RANGE') return copy.issues.BIRTH_YEAR_RANGE(birthYears.min, birthYears.max);
  return copy.issues[issue];
}

/** The missing-fields sentence with the field names in the person's language. */
export function missingFieldsMessage(copy: EatingPlanCopy, fields: readonly BodyField[]): string {
  return copy.missingFields(fields.map(field => copy.fields[field]).join(copy.listSeparator));
}
