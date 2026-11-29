import { Component, type ErrorInfo, type PropsWithChildren } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type State = { error: Error | null };

/**
 * Last-resort screen for a render failure, such as a missing EXPO_PUBLIC_API_URL or an unreachable backend.
 * It must not depend on the theme or language providers (those may be what failed), so it uses fixed,
 * high-contrast colours and bilingual copy. The raw error is logged, never shown to the user.
 */
export class AppErrorBoundary extends Component<PropsWithChildren, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Remy render failed', error, info.componentStack);
  }

  private retry = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    return <ScrollView contentContainerStyle={styles.screen} accessibilityLiveRegion="polite">
      <View style={styles.card}>
        <Text style={styles.title} accessibilityRole="header">Remy can&apos;t reach your kitchen right now.</Text>
        <Text style={styles.body}>Check your connection, then try again. Your saved items on this device are safe.</Text>
        <Text style={styles.arabicTitle} accessibilityRole="header">تعذّر الوصول إلى مطبختك الآن.</Text>
        <Text style={styles.arabicBody}>تحقّق من اتصالك ثم حاول مرة أخرى. عناصرك المحفوظة على هذا الجهاز آمنة.</Text>
        <Pressable accessibilityRole="button" onPress={this.retry} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
          <Text style={styles.buttonText}>Try again · حاول مرة أخرى</Text>
        </Pressable>
      </View>
    </ScrollView>;
  }
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: '#FFFDF4' },
  card: { gap: 12, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: '#DCDDEA', backgroundColor: '#FFFFFF', maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: '#0E1440' },
  body: { fontSize: 15, lineHeight: 22, color: '#4B5070' },
  arabicTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#0E1440', textAlign: 'right', writingDirection: 'rtl', marginTop: 8 },
  arabicBody: { fontSize: 15, lineHeight: 22, color: '#4B5070', textAlign: 'right', writingDirection: 'rtl' },
  button: { minHeight: 52, borderRadius: 14, backgroundColor: '#1734BE', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 8 },
  buttonPressed: { backgroundColor: '#10268F' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
