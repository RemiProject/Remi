import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { I18nManager, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HomeLanguage } from '@/i18n/home';
import { useRemyTheme } from '@/theme/provider';
import { usePreferenceTransition } from './preference-transition-provider';

export const LANGUAGE_KEY = 'remi.cookbook.preferences.language';
const LanguageContext = createContext<{
  language: HomeLanguage; selection: HomeLanguage; ready: boolean; saving: boolean; error: boolean;
  setLanguage: (language: HomeLanguage) => Promise<void>; retry: () => Promise<void>;
} | null>(null);
export function LanguageProvider({ children }: PropsWithChildren) {
  const transition = usePreferenceTransition();
  const { colors, mode } = useRemyTheme();
  const [language, updateLanguage] = useState<HomeLanguage>(() => I18nManager.isRTL || Intl.DateTimeFormat().resolvedOptions().locale.startsWith('ar') ? 'ar' : 'en');
  const [pendingLanguage, setPendingLanguage] = useState<HomeLanguage | null>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const revision = useRef(0);
  const languageRef = useRef(language);
  const transitioning = useRef(false);
  const reading = useRef<Promise<void> | null>(null);
  const retry = useCallback(() => {
    if (reading.current) return reading.current;
    setReady(false);
    setError(false);
    reading.current = AsyncStorage.getItem(LANGUAGE_KEY).then((value) => {
      if (value !== null && value !== 'en' && value !== 'ar') throw new Error('Invalid language preference');
      if (value) {
        languageRef.current = value;
        updateLanguage(value);
      }
      setReady(true);
    }).catch(() => { setError(true); }).finally(() => { reading.current = null; });
    return reading.current;
  }, []);
  useEffect(() => { void retry(); }, [retry]);
  const setLanguage = async (next: HomeLanguage) => {
    if (!ready || (next !== 'en' && next !== 'ar') || next === languageRef.current || transitioning.current) return;
    transitioning.current = true;
    const selection = ++revision.current;
    setSaving(true); setPendingLanguage(next);
    try {
      await transition(() => {
        languageRef.current = next;
        updateLanguage(next);
        if (revision.current === selection) setPendingLanguage(null);
      }, `language:${next}`, {
        languageOverlay: {
          // Keep this copy in the outgoing language while the live tree updates behind it.
          message: languageRef.current === 'ar' ? 'جارٍ تغيير اللغة…' : 'Changing language…',
          colors: {
            backdrop: mode === 'dark' ? 'rgba(0, 0, 0, 0.42)' : 'rgba(14, 20, 64, 0.22)',
            surface: colors.surfaceElevated,
            text: colors.text,
            accent: colors.accent,
            shadow: colors.shadow,
          },
        },
      });
      const operation = queue.current.then(async () => {
        try { await AsyncStorage.setItem(LANGUAGE_KEY, next); if (revision.current === selection) setError(false); }
        catch { if (revision.current === selection) setError(true); }
      });
      queue.current = operation;
      await operation;
    } finally {
      if (revision.current === selection) {
        setPendingLanguage(null);
        setSaving(false);
      }
      transitioning.current = false;
    }
  };
  return <LanguageContext.Provider value={{ language, selection: pendingLanguage ?? language, ready, saving, error, setLanguage, retry }}>
    <View style={{ flex: 1, direction: language === 'ar' ? 'rtl' : 'ltr' }}>{children}</View>
  </LanguageContext.Provider>;
}
export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage requires LanguageProvider');
  return value;
}
