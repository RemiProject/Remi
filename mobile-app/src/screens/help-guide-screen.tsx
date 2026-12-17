import { useState } from 'react';
import { LayoutAnimation, Platform, Pressable, UIManager, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText, Card } from '@/components/ui/core';
import { HelpLayout } from '@/components/help/help-ui';
import { Icon, type IconName } from '@/components/ui/icon';
import { helpArticles } from '@/i18n/help';
import { useLanguage } from '@/providers/language-provider';
import { useRemyTheme } from '@/theme/provider';
import { radii, spacing } from '@/theme/tokens';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const articleIcons: Record<string, IconName> = {
  account: 'profile',
  kitchen: 'kitchen',
  shopping: 'shopping',
  planning: 'mealPlan',
  recipes: 'bookOpen',
  household: 'community',
  preferences: 'settings',
};

function AccordionRow({ id, title, content, expanded, last, onPress }: {
  id: string; title: string; content: string; expanded: boolean; last: boolean; onPress: () => void;
}) {
  const { language } = useLanguage();
  const rtl = language === 'ar';
  const { colors } = useRemyTheme();
  const reducedMotion = useReducedMotion();
  const rotation = useSharedValue(expanded ? 1 : 0);
  rotation.set(withTiming(expanded ? 1 : 0, {
    duration: reducedMotion ? 0 : 220,
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  }));
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get() * 180}deg` }] }));
  return <View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={title}
      onPress={onPress} style={({ pressed }) => ({ minHeight: 62, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
        direction: rtl ? 'rtl' : 'ltr', flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        backgroundColor: pressed ? colors.pressedSurface : colors.surface })}>
      <View style={{ width: 38, height: 38, flexShrink: 0, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft }}>
        <Icon name={articleIcons[id] ?? 'info'} size={21} strokeWidth={1.8} color={colors.primary} />
      </View>
      <AppText style={{ flex: 1, fontSize: 16, lineHeight: 21, fontWeight: '600' }}>{title}</AppText>
      <Animated.View style={chevronStyle}><Icon name="chevronDown" size={18} color={colors.textSubtle} /></Animated.View>
    </Pressable>
    {expanded && <View style={{ paddingStart: 62, paddingEnd: spacing.lg, paddingBottom: spacing.lg }}>
      <AppText style={{ fontSize: 15, lineHeight: 22, fontWeight: '400' }}>{content}</AppText>
    </View>}
    {!last && <View style={{ height: 1, marginStart: 62, marginEnd: spacing.md, backgroundColor: colors.divider }} />}
  </View>;
}

export default function HelpGuideScreen() {
  const { language } = useLanguage();
  const rtl = language === 'ar';
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState<string>();
  const articles = helpArticles[language];
  const toggle = (id: string) => {
    if (!reducedMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity));
    }
    setExpanded(current => current === id ? undefined : id);
  };
  return <HelpLayout title={rtl ? 'البدء' : 'Getting started'}>
    <View style={{ gap: spacing.xs }}>
      <AppText style={{ fontSize: 18, lineHeight: 23, fontWeight: '600' }}>{rtl ? 'مرحباً بك في Remy' : 'Welcome to Remy'}</AppText>
      <AppText muted style={{ fontSize: 15, lineHeight: 21 }}>{rtl ? 'تعرّف على أفضل طريقة للاستفادة من مطبخك.' : 'Learn how to make the most of your kitchen.'}</AppText>
    </View>
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {articles.map((article, index) => <AccordionRow key={article.id} id={article.id} title={article.title} content={article.content}
        expanded={expanded === article.id} last={index === articles.length - 1} onPress={() => toggle(article.id)} />)}
    </Card>
  </HelpLayout>;
}
