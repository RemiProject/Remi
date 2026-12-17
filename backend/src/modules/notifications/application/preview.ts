import type { NotificationKind } from './notification.factory.js';

export interface PreviewSource {
  id: string;
  kind: NotificationKind;
  language: string;
  detailed?: boolean;
  estimated?: boolean | null;
  food?: string | null;
  days?: number | null;
  quantity?: string | null;
  unit?: string | null;
  period?: string | null;
  recipe?: string | null;
  servings?: string | null;
  needed?: number | null;
  leftHome?: boolean | null;
}

// Only curated catalogue labels may be interpolated. Never accept user-authored
// recipe, household or list names, receipt text, identities or health data.
export function preview(s: PreviewSource) {
  const ar = s.language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const num = (n: number) => n.toLocaleString(ar ? 'ar-EG' : 'en', {maximumFractionDigits: 12});
  const label = (v?: string | null) => s.detailed && v && /^[\p{L}\p{M} '&(),’-]{1,52}$/u.test(v) ? v.trim() : '';
  const food = label(s.food);
  const recipe = label(s.recipe);
  const pair = (title: string, body: string) => ({ title, body });
  const count = (n: number, singular: string, one: string, two: string, plural: string, many: string) =>
    t(num(n)+' '+singular+(n === 1 ? '' : 's'), n === 1 ? one : n === 2 ? two : num(n)+' '+(n%100 >= 3 && n%100 <= 10 ? plural : many));
  switch (s.kind) {
    case 'EXPIRY_SOON':
    case 'EXPIRY_REVIEW': {
      const past = s.kind === 'EXPIRY_REVIEW';
      const date = s.estimated === true ? t('Estimated storage date','موعد التخزين التقديري')
        : s.estimated === false ? t('Recorded expiry date','تاريخ الصلاحية المسجّل') : t('Kitchen date','موعد المراجعة');
      const days = s.detailed ? s.days : null;
      const when = past ? t('has passed','مضى') : days == null || days < 0 ? t('coming up','يقترب')
        : days === 0 ? t('today','اليوم') : days === 1 ? t('tomorrow','غدًا')
        : t('in '+num(days)+' days', days === 2 ? 'بعد يومين' : 'بعد '+num(days)+' أيام');
      const title = food ? food+' · '+date+' '+when : date+' '+when;
      return pair(title, s.estimated === true
        ? t('Check the item and its label. This date is an estimate.','راجع الصنف وبيانات العبوة، فالموعد تقديري.')
        : t('Check the package date and storage instructions.','راجع تاريخ الصلاحية وتعليمات التخزين على العبوة.'));
    }
    case 'LOW_STOCK': {
      const title = food ? t('Running low on '+food,'المخزون منخفض · '+food) : t('Low kitchen stock','مخزون المطبخ منخفض');
      const q = Number(s.quantity);
      const units: Record<string,string> = { GRAM:t('g','جم'), KILOGRAM:t('kg','كجم'), MILLILITER:t('ml','مل'), LITER:t('L','لتر') };
      if (s.detailed && q > 0 && Number.isFinite(q) && q >= 1e-12 && s.unit && (Object.hasOwn(units,s.unit) || s.unit === 'PIECE')) {
        const amount = s.unit === 'PIECE' ? count(q,'piece','قطعة واحدة','قطعتان','قطع','قطعة') : num(q)+' '+units[s.unit];
        return pair(title,t(amount+' remaining in your kitchen.','المتبقي في المطبخ: '+amount+'.'));
      }
      return pair(title,t('An item reached your restock threshold.','بلغ أحد الأصناف الحد الذي حددته لإعادة الشراء.'));
    }
    case 'MEAL_REMINDER': {
      const times: Record<string,string> = { BREAKFAST:t('Time for breakfast','حان وقت الإفطار'), LUNCH:t('Time for lunch','حان وقت الغداء'),
        DINNER:t('Time for dinner','حان وقت العشاء'), SNACK:t('Time for a snack','حان وقت وجبة خفيفة') };
      const title = (s.detailed && s.period && times[s.period]) || t('Planned meal reminder','تذكير بوجبة مخططة');
      const n = Number(s.servings);
      const servings = s.detailed && Number.isFinite(n) && n > 0 ? count(n,'serving','حصة واحدة','حصتان','حصص','حصة') : '';
      return pair(title,[recipe,servings].filter(Boolean).join(' — ') || t('It’s time for a meal on your plan.','حان موعد إحدى وجباتك المخططة.'));
    }
    case 'HYDRATION_REMINDER':
      return pair(t('Time to drink water','حان وقت شرب الماء'),t('Take a moment for a glass of water.','خذ استراحة قصيرة واشرب كوبًا من الماء.'));
    case 'SHOPPING_REMINDER': {
      const n = s.needed;
      const remaining = s.detailed && n && n > 0 ? count(n,'item','صنف واحد','صنفان','أصناف','صنفًا') : '';
      return pair(t('Shopping list reminder','تذكير بقائمة التسوق'),remaining
        ? t(remaining+' left to buy.','بقي في قائمة التسوق '+remaining+'.')
        : t('You still have items to buy.','ما زالت هناك أصناف تحتاج إلى شرائها.'));
    }
    case 'PURCHASE_RECEIVED':
      return pair(t('Purchases received','تم استلام المشتريات'),t('Your kitchen stock now includes the new purchases.','أُضيفت المشتريات إلى مخزون المطبخ.'));
    case 'MEMBER_CHANGED':
      return pair(t('Household membership changed','تغيّر أعضاء المنزل'),s.detailed && s.leftHome != null
        ? s.leftHome ? t('A member left your household.','غادر أحد الأعضاء المنزل.') : t('A new member joined your household.','انضم عضو جديد إلى المنزل.')
        : t('Review who has access to your kitchen.','راجع من يمكنه الوصول إلى مطبخك.'));
    case 'HOUSEHOLD_INVITE':
      return pair(t('Kitchen invitation','دعوة إلى مطبخ مشترك'),t('Check your email to review the invitation.','راجع بريدك الإلكتروني للاطّلاع على الدعوة.'));
    case 'ACCOUNT_SECURITY':
      return pair(t('Account security update','تحديث أمان الحساب'),t('Review a recent change to your account security.','راجع تغييرًا حديثًا في إعدادات أمان حسابك.'));
    case 'RECOMMENDATION_READY':
      return pair(t('New kitchen suggestion','اقتراح جديد لمطبخك'),t('A kitchen recommendation is ready to review.','لديك توصية جديدة للمطبخ يمكنك مراجعتها.'));
    case 'SAFETY_REVIEW':
      return pair(t('Kitchen safety check','مراجعة سلامة الطعام'),t('Review a kitchen item before using it.','تحقّق من أحد أصناف المطبخ قبل استخدامه.'));
  }
}
