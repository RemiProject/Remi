export const backendKitchenMessages = {
  en: {
    homeSignInTitle: 'Sign in to see your kitchen and recipe ideas from your food',
    title: 'Kitchen', signInTitle: 'Sign in to see your kitchen', signInBody: 'Your kitchen is saved securely with your account.', signIn: 'Sign in',
    loading: 'Loading your kitchen…', empty: 'Your kitchen is empty', emptyBody: 'Your household’s food will appear here.',
    household: 'We couldn’t set up your household. Retry or check your household in More.',
    forbidden: 'You no longer have access to this kitchen. Check your household in More.',
    network: 'Can’t reach your kitchen. Check your connection and retry.', households: 'Open More',
    error: 'Could not load your kitchen. Check your connection and try again.', retry: 'Retry',
    device: 'On this device', deviceBody: 'Read-only local items. Not imported into your household. Nothing on this device has been changed.',
    deviceError: 'The items on this device could not be read.', deviceLoading: 'Checking items on this device…',
    saved: 'foods in your household', writesSoon: 'Editing name, dates and storage is coming soon.',
    add: 'Add food', edit: 'Edit', delete: 'Delete', readOnly: 'Read-only', storage: 'Storage',
    search: 'Search your food', all: 'All', name: 'Name', expiry: 'Expiry', useFirst: 'Use first',
    none: 'No matching food', clear: 'Clear search and filters', unknown: 'No expiration date', today: 'Expires today', expired: 'Past expiration date',
    days: 'Days until expiration:', about: 'about', estimated: 'Estimated from USDA shelf-life averages for where it is kept. Check the food before eating it.', bought: 'Bought', back: 'Back', notFound: 'This food is unavailable. Return to Kitchen or retry.',
    TABLESPOON: 'tbsp', TEASPOON: 'tsp', COUNTER: 'Counter', OTHER: 'Other',
  },
  ar: {
    homeSignInTitle: 'سجّل الدخول لترى مطبخك وأفكار وصفات من طعامك',
    title: 'المطبخ', signInTitle: 'سجّل الدخول لعرض مطبخك', signInBody: 'يُحفظ مطبخك بأمان مع حسابك.', signIn: 'تسجيل الدخول',
    loading: 'جارٍ تحميل مطبخك…', empty: 'مطبخك فارغ', emptyBody: 'سيظهر طعام منزلك هنا.',
    household: 'تعذّر إعداد منزلك. أعد المحاولة أو راجع إعدادات المنزل في «المزيد».',
    forbidden: 'لم يعد بإمكانك فتح هذا المطبخ. راجع إعدادات المنزل في «المزيد».',
    network: 'تعذّر الاتصال بمطبخك. تحقّق من اتصالك بالإنترنت وأعد المحاولة.', households: 'فتح المزيد',
    error: 'تعذّر تحميل مطبخك. تحقّق من الاتصال وحاول مرة أخرى.', retry: 'أعد المحاولة',
    device: 'على هذا الجهاز', deviceBody: 'عناصر محلية للقراءة فقط. لم تُستورد إلى منزلك، ولم تتغير أي بيانات على هذا الجهاز.',
    deviceError: 'تعذّرت قراءة العناصر على هذا الجهاز.', deviceLoading: 'جارٍ التحقّق من عناصر هذا الجهاز…',
    saved: 'أطعمة في منزلك', writesSoon: 'تعديل الاسم والتواريخ ومكان التخزين سيتوفر قريباً.',
    add: 'إضافة طعام', edit: 'تعديل', delete: 'حذف', readOnly: 'للقراءة فقط', storage: 'التخزين',
    search: 'ابحث عن طعامك', all: 'الكل', name: 'الاسم', expiry: 'تاريخ الانتهاء', useFirst: 'استخدم أولاً',
    none: 'لا يوجد طعام مطابق', clear: 'مسح البحث والفلاتر', unknown: 'لا يوجد تاريخ انتهاء', today: 'ينتهي اليوم', expired: 'تجاوز تاريخ الانتهاء',
    days: 'الأيام المتبقية للانتهاء:', about: 'حوالي', estimated: 'تقدير من متوسطات مدة الحفظ لدى وزارة الزراعة الأمريكية حسب مكان الحفظ. افحص الطعام قبل تناوله.', bought: 'تاريخ الشراء', back: 'رجوع', notFound: 'هذا الطعام غير متاح. عُد إلى المطبخ أو أعد المحاولة.',
    TABLESPOON: 'م.ك', TEASPOON: 'م.ص', COUNTER: 'على سطح العمل', OTHER: 'أخرى',
  },
} as const;

/** "2 days left", "About 3 days left" (an estimated date); Arabic keeps its existing wording. */
export const daysLeftLabel = (language: 'en' | 'ar', n: string, count: number, about: boolean) => language === 'ar'
  ? `الأيام المتبقية للانتهاء: ${about ? 'حوالي ' : ''}${n}`
  : `${about ? 'About ' : ''}${n} ${count === 1 ? 'day' : 'days'} left`;
