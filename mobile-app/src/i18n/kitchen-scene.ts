import type { Place } from '@/domain/kitchen-places';

const en = {
  places: { fridge: 'Fridge', freezer: 'Freezer', pantry: 'Pantry', counter: 'Counter', other: 'Other' } satisfies Record<Place, string>,
  zones: {
    fridge: { top: 'Top shelf', middle: 'Middle shelf', crisper: 'Crisper drawer', door: 'Door' },
    freezer: { meat: 'Meat and fish drawer', shelf: 'Freezer shelf' },
    pantry: { top: 'Top shelf', middle: 'Grains and beans', bottom: 'Bottom shelf' },
    counter: { bowl: 'Fruit bowl', board: 'On the counter' },
    other: { shelf: 'Other' },
  } as Record<Place, Record<string, string>>,
  useFirst: 'Use first', allFresh: 'Nothing due soon', empty: 'Empty', more: (n: number) => `+${n}`,
  items: (n: number) => n === 1 ? '1 item' : `${n} items`,
  soonCount: (n: number) => `${n} to use soon`, expiredCount: (n: number) => `${n} past date`,
  open: (place: string) => `Open the ${place.toLowerCase()}`,
  list: 'List', kitchen: 'Kitchen', switchToList: 'Show as a list', switchToKitchen: 'Show as a kitchen',
  emptyPlace: (place: string) => `Your ${place.toLowerCase()} is empty`, emptyPlaceBody: 'Food you add here will show up on these shelves.',
  emptyZone: 'Nothing here yet',
  today: 'Today', tomorrow: '1 day', days: (n: number) => `${n} days`, expired: 'Past date',
  moveTo: 'Move to', details: 'All details', close: 'Close', moved: (place: string) => `Moved to the ${place.toLowerCase()}.`,
  estimated: 'Estimated date',
  batches: (n: number) => `${n} batches`,
  title: 'My kitchen' as string, add: 'Add food' as string, search: 'Find something in your kitchen' as string, noMatch: 'Nothing like that in your kitchen yet.' as string,
  greeting: (hour: number): string => hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : hour >= 17 && hour < 22 ? 'Good evening' : 'Late-night snack?',
};
type Messages = typeof en;
const ar: Messages = {
  places: { fridge: 'الثلاجة', freezer: 'الفريزر', pantry: 'الخزانة', counter: 'سطح العمل', other: 'أخرى' },
  zones: {
    fridge: { top: 'الرف العلوي', middle: 'الرف الأوسط', crisper: 'درج الخضار', door: 'الباب' },
    freezer: { meat: 'درج اللحوم والأسماك', shelf: 'رف الفريزر' },
    pantry: { top: 'الرف العلوي', middle: 'الحبوب والبقوليات', bottom: 'الرف السفلي' },
    counter: { bowl: 'سلة الفاكهة', board: 'على سطح العمل' },
    other: { shelf: 'أخرى' },
  },
  useFirst: 'استخدم أولاً', allFresh: 'لا شيء قريب الانتهاء', empty: 'فارغ', more: n => `+${n.toLocaleString('ar')}`,
  items: n => n === 0 ? 'فارغ' : n === 1 ? 'عنصر واحد' : n === 2 ? 'عنصران' : n.toLocaleString('ar') + (n % 100 >= 3 && n % 100 <= 10 ? ' عناصر' : n % 100 >= 11 ? ' عنصرًا' : ' عنصر'),
  soonCount: n => `${n.toLocaleString('ar')} للاستخدام قريباً`, expiredCount: n => n.toLocaleString('ar') + ' منتهي الصلاحية',
  open: place => `افتح ${place}`,
  list: 'قائمة', kitchen: 'المطبخ', switchToList: 'اعرض كقائمة', switchToKitchen: 'اعرض كمطبخ',
  emptyPlace: place => `لا يوجد طعام في ${place}`, emptyPlaceBody: 'الطعام الذي تضيفه هنا سيظهر على هذه الرفوف.',
  emptyZone: 'لا شيء هنا بعد',
  today: 'اليوم', tomorrow: 'يوم واحد', days: n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n.toLocaleString('ar') + (n % 100 >= 3 && n % 100 <= 10 ? ' أيام' : n % 100 >= 11 ? ' يومًا' : ' يوم'), expired: 'منتهي الصلاحية',
  moveTo: 'انقل إلى', details: 'كل التفاصيل', close: 'إغلاق', moved: place => `نُقل إلى ${place}.`,
  estimated: 'تاريخ تقديري',
  batches: n => n === 1 ? 'دفعة واحدة' : n === 2 ? 'دفعتان' : n.toLocaleString('ar') + (n % 100 >= 3 && n % 100 <= 10 ? ' دفعات' : ' دفعة'),
  title: 'مطبخي', add: 'إضافة طعام', search: 'ابحث عن شيء في مطبخك', noMatch: 'لا يوجد شيء كهذا في مطبخك بعد.',
  greeting: hour => hour >= 5 && hour < 12 ? 'صباح الخير' : hour >= 12 && hour < 17 ? 'نهارك سعيد' : hour >= 17 && hour < 22 ? 'مساء الخير' : 'وجبة خفيفة متأخرة؟',
};
export const kitchenSceneMessages = { en, ar };

/** Short freshness words for a tile: shown with the colour, never instead of it. */
export const dueLabel = (t: Messages, days: number | null) =>
  days === null ? null : days < 0 ? t.expired : days === 0 ? t.today : days === 1 ? t.tomorrow : t.days(days);
