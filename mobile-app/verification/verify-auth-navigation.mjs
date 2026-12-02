import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = relative => fs.readFile(new URL(`../${relative}`, import.meta.url), 'utf8');
const [layout, tabs, startup, authScreen, verification, reset, home, authUi] = await Promise.all([
  read('src/app/_layout.tsx'),
  read('src/app/(tabs)/_layout.tsx'),
  read('src/components/startup-gate.tsx'),
  read('src/screens/auth-screen.tsx'),
  read('src/screens/email-verification-screen.tsx'),
  read('src/screens/forgot-password-screen.tsx'),
  read('src/screens/home-screen.tsx'),
  read('src/components/auth-ui.tsx'),
]);

const protectedStart = layout.indexOf('<Stack.Protected guard={!!user} redirectTo="/login">');
const authStart = layout.indexOf('<Stack.Protected guard={!user} redirectTo="/">');
const protectedSource = layout.slice(protectedStart, authStart);
const authSource = layout.slice(authStart, layout.indexOf('<Stack.Screen name="legal"'));
assert.ok(protectedStart >= 0 && authStart > protectedStart, 'Root route guards are missing or ordered incorrectly');
assert.match(layout, /unstable_settings = \{ anchor: '\(tabs\)' \}/, 'Authenticated Home shell is not the root anchor');
assert.match(layout, /guard=\{!!user\} redirectTo="\/login"/, 'Protected routes do not explicitly fall back to Login');
assert.match(layout, /guard=\{!user\} redirectTo="\/"/, 'Authentication routes do not explicitly fall back to Home');
assert.ok(layout.indexOf('redirectTo="/login"') < layout.indexOf('<Stack.Screen name="legal"'), 'Privacy Policy can precede the unauthenticated fallback');

for (const route of [
  '(tabs)', 'onboarding', 'account-security', 'about', 'connected-accounts', 'cooked-it', 'cooking/[id]', 'edit-profile',
  'feature', 'food/[id]', 'food/edit/[id]', 'food/manual', 'food-entry', 'import-recipe', 'place/[place]', 'plan',
  'privacy-account', 'quick-add', 'quick-shopping', 'receipt', 'recipes/[id]', 'scan', 'team', 'image-credits',
]) assert.match(protectedSource, new RegExp(`name=["']${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`), `${route} is not protected`);

for (const route of ['login', 'signup', 'forgot-password', 'reset-password', 'verify-email-code']) {
  assert.match(authSource, new RegExp(`name=["']${route}["']`), `${route} is not in the unauthenticated stack`);
  assert.doesNotMatch(protectedSource, new RegExp(`name=["']${route}["']`));
}

assert.match(startup, /auth\.ready/);
assert.match(startup, /onboarding\.status !== 'loading'/);
assert.ok(startup.indexOf('auth.ready') < startup.indexOf('? children : <AppSkeleton'), 'Navigation can mount before authentication restoration');
assert.match(tabs, /onboarding\.status === 'ready' && !onboarding\.record/);
assert.doesNotMatch(home, /Your kitchen, all together|Sign in to your kitchen|Create an account/);
assert.doesNotMatch(authScreen, /feature:\s*['"]profile['"]/);
assert.match(authScreen, /result\.ok[\s\S]*router\.replace\('\/'\)/);
assert.match(authScreen, /signup \? \(\) =>[\s\S]*: undefined/);
assert.match(authUi, /onBack\?: \(\) => void/);
assert.match(authUi, /\{onBack && <Button/);
assert.match(verification, /if \(signedIn\)[\s\S]*launch\.play\(\)[\s\S]*router\.replace\('\/'\)/);
assert.match(reset, /if \(login\.ok\)[\s\S]*launch\.play\(\)[\s\S]*router\.replace\('\/'\)/);
assert.doesNotMatch(layout, /router\.(push|replace|navigate)/, 'Root guard must be declarative to avoid redirect races');
assert.doesNotMatch(layout, /redirectTo="\/legal/, 'Legal pages must never be an automatic guard destination');
console.log('Authentication-gated root navigation and Home destinations verified');
