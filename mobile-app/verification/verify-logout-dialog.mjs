import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = relative => fs.readFile(new URL(`../${relative}`, import.meta.url), 'utf8');
const [dialog, more, messages] = await Promise.all([
  read('src/components/ui/action-confirm-dialog.tsx'),
  read('src/screens/more-screen.tsx'),
  read('src/i18n/logout.ts'),
]);

assert.match(dialog, /const OPEN_MS = 220/);
assert.match(dialog, /const CLOSE_MS = 170/);
assert.match(dialog, /useReducedMotion/);
assert.match(dialog, /duration: reduced \? 0 : OPEN_MS/);
assert.match(dialog, /duration: reduced \? 0 : CLOSE_MS/);
assert.match(dialog, /scale: 0\.96 \+ progress\.get\(\) \* 0\.04/);
assert.match(dialog, /width: '88%', maxWidth: 340/);
assert.match(dialog, /borderRadius: 24, padding: 24/);
assert.match(dialog, /width: 58, height: 58/);
assert.match(dialog, /backgroundColor: colors\.destructiveSurface/);
assert.match(dialog, /backgroundColor: colors\.destructive/);
assert.match(dialog, /minHeight: 48/);
assert.match(dialog, /gap: 12/);
assert.match(dialog, /onRequestClose=\{dismiss\}/);
assert.match(dialog, /if \(busy \|\| closing\) return/);
assert.match(dialog, /disabled=\{busy \|\| closing\}/);
assert.match(dialog, /ActivityIndicator/);
assert.match(dialog, /accessibilityViewIsModal/);
assert.match(dialog, /accessibilityRole="alert"/);
assert.match(dialog, /onPress=\{\(\) => \{\}\}/, 'Inside taps must not reach the dismissing backdrop');

assert.doesNotMatch(more, /Alert\.alert/);
assert.match(more, /<ActionConfirmDialog/);
assert.match(more, /if \(logoutBusy\) return/);
assert.match(more, /await auth\.logout\(\)/);
assert.match(more, /catch \{ setLogoutError\(logoutCopy\.error\)/);
assert.match(more, /setLogoutOpen\(true\)/);
assert.match(more, /if \(!logoutBusy\)/);

for (const copy of [
  'Log out?', 'Are you sure you want to log out of your account?', 'Your kitchen data will be saved.', 'Cancel',
  'تسجيل الخروج؟', 'هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟', 'ستظل بيانات مطبخك محفوظة.', 'إلغاء',
]) assert.ok(messages.includes(copy), `Missing localized logout copy: ${copy}`);

console.log('Premium logout dialog design and interaction safeguards verified');
