import { useLocalSearchParams, router } from 'expo-router';
import { Modal, Pressable, View } from 'react-native';
import { AppText, Button } from '@/components/ui/core';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { spacing } from '@/theme/tokens';

export default function QuickLog() {
  const { meal } = useLocalSearchParams<{ meal?: string }>(); const { language } = useLanguage(); const { colors } = useRemyTheme(); const ar = language === 'ar'; const label = typeof meal === 'string' ? meal[0] + meal.slice(1).toLowerCase() : (ar ? 'وجبة' : 'Meal');
  return <Modal transparent animationType="slide" onRequestClose={() => router.back()}><Pressable onPress={() => router.back()} style={{ flex: 1, backgroundColor: '#09142766', justifyContent: 'flex-end' }}><Pressable onPress={() => undefined} style={{ backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.lg, gap: spacing.md }}><View style={{ alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.divider }}/><AppText variant="heading">{ar ? `سجّل ${label}` : `Log ${label}`}</AppText><AppText muted>{ar ? 'ابحث عن طعام أو أضفه من مطبخك. ستراجع الكمية قبل الحفظ.' : 'Search food or add from your kitchen. You will review the portion before saving.'}</AppText><Button label={ar ? 'ابحث عن طعام' : 'Search food'} icon="search" onPress={() => router.replace('/food-entry')} rtl={ar}/><Button variant="secondary" label={ar ? 'إضافة طعام يدوياً' : 'Add food manually'} onPress={() => router.replace('/food/manual')} rtl={ar}/><Button variant="text" label={ar ? 'إلغاء' : 'Cancel'} onPress={() => router.back()} rtl={ar}/></Pressable></Pressable></Modal>;
}
