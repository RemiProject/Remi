import type { HomeLanguage } from './home';

export const logoutMessages: Record<HomeLanguage, {
  title: string; description: string; support: string; cancel: string; confirm: string; loading: string; error: string;
}> = {
  en: {
    title: 'Log out?',
    description: 'Are you sure you want to log out of your account?',
    support: 'Your kitchen data will be saved.',
    cancel: 'Cancel',
    confirm: 'Log out',
    loading: 'Logging out…',
    error: 'Could not complete logout. Please try again.',
  },
  ar: {
    title: 'تسجيل الخروج؟',
    description: 'هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟',
    support: 'ستظل بيانات مطبخك محفوظة.',
    cancel: 'إلغاء',
    confirm: 'تسجيل الخروج',
    loading: 'جارٍ تسجيل الخروج…',
    error: 'تعذّر إكمال تسجيل الخروج. حاول مجددًا.',
  },
};
