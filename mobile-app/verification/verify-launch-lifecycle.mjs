import fs from 'node:fs';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const overlay = read('src/components/launch/launch-overlay.tsx');
const context = read('src/components/launch/launch-context.tsx');
const auth = read('src/screens/auth-screen.tsx');
const verification = read('src/screens/email-verification-screen.tsx');
const reset = read('src/screens/forgot-password-screen.tsx');

if (overlay.includes('borderBottomLeftRadius') || overlay.includes('usePathname')) throw new Error('Launch overlay still has route or rounded-edge coupling');
for (const token of ["bottom: 0", "zIndex: 10000", "palette['Lemon Yellow']", 'pointerEvents="auto"']) if (!overlay.includes(token)) throw new Error(`Launch overlay missing ${token}`);
if (!context.includes('play: () => void') || !context.includes('if (!done) return')) throw new Error('Central duplicate-safe replay controller missing');
for (const [name, source] of [['login', auth], ['verified registration', verification], ['password reset login', reset]]) if (!source.includes('launch.play()')) throw new Error(`${name} does not trigger the root animation`);
if (auth.indexOf('launch.play()') < auth.indexOf('if (result.ok)')) throw new Error('Failed login could trigger animation');
console.log('Root launch coverage and successful-auth trigger lifecycle verified');
