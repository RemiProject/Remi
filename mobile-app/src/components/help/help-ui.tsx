import { router } from 'expo-router';
import { Pressable, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Card, PageHeader, Screen } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';

export function HelpLayout({ title, children, gap = spacing.lg, scrollRef }: { title: string; children: React.ReactNode; gap?: number; scrollRef?: React.Ref<ScrollViewInstance> }) {
  const { language } = useLanguage(); const rtl = language === 'ar'; const { colors } = useRemyTheme();
  return <SafeAreaView style={{ flex:1, backgroundColor:colors.background }} edges={['top', 'bottom', 'left', 'right']}><Screen rtl={rtl} contentGap={gap} scrollRef={scrollRef}>
    <PageHeader compact title={title} back={
      <Pressable accessibilityRole="button" accessibilityLabel={rtl ? 'رجوع' : 'Back'}
        onPress={() => router.canGoBack() ? router.back() : router.replace('/contact')}
        style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="back" rtl={rtl} color={colors.text} />
      </Pressable>
    } />{children}
  </Screen></SafeAreaView>;
}
export function HelpMenuRow({ icon, title, description, onPress }: { icon:IconName; title:string; description:string; onPress:()=>void }) {
  const { language }=useLanguage(); const rtl=language==='ar'; const { colors }=useRemyTheme();
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>({ minHeight:64,paddingHorizontal:spacing.md,paddingVertical:spacing.sm,direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row',alignItems:'center',gap:spacing.md,backgroundColor:pressed?colors.pressedSurface:colors.surface })}><View style={{ width:38,height:38,borderRadius:radii.md,alignItems:'center',justifyContent:'center',backgroundColor:colors.primarySoft }}><Icon name={icon} size={20} color={colors.primary}/></View><View style={{ flex:1,gap:2 }}><AppText style={{ fontSize:16,lineHeight:21,fontWeight:'500' }}>{title}</AppText><AppText variant="caption" muted>{description}</AppText></View><Icon name="chevron" rtl={rtl} size={17} color={colors.textSubtle}/></Pressable>;
}
export function HelpGroup({ children }: { children:React.ReactNode }) { return <Card style={{ padding:0,overflow:'hidden' }}>{children}</Card>; }
