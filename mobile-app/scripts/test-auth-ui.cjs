const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, file);
const { AuthStore } = require('../src/repositories/auth-store.ts');
const { authErrorKey } = require('../src/services/auth-validation.ts');
const authForm = require('../src/services/auth-form.ts');
const { authMessages } = require('../src/i18n/auth.ts');
const user = { id: 'test-user', name: 'Test User', email: 'test@example.invalid', timezone: 'Africa/Cairo', languageCode: 'en', emailVerifiedAt: null };
const refs = { countries: [{ code: 'EG', name: 'Egypt' }], locales: [{ code: 'en-EG', name: 'English', languageCode: 'en' }] };
const valid = { email: user.email, identifier: user.email, password: 'Test-password1!', firstName: 'Test', lastName: 'User', username: 'test_user', phoneNumber: '+201012345678', consent: true };
const tick = () => new Promise(resolve => setImmediate(resolve));

// The same lightweight component harness pattern used by the existing screen tests.
function screenHarness({ signup = false, service = {}, language = 'en', snapshot, backendInventory = true } = {}) {
  const states = [], effects = [], routes = [];
  let cursor = 0;
  const auth = snapshot || { user: null, ready: true, busy: false, error: null,
    loginWithResult: async () => ({ ok: true }), logout: async () => {}, restore: async () => {} };
  const element = (type, props) => ({ type, props });
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }];
    },
    useRef(initial) { const [value] = this.useState(() => ({ current: initial })); return value; },
    useEffect(effect, deps) {
      const i = cursor++;
      if (!states[i] || deps.some((d, n) => d !== states[i][n])) { states[i] = deps; effects.push(effect); }
    },
  };
  // Transpiled hooks are called as standalone functions.
  react.useRef = initial => { const [value] = react.useState(() => ({ current: initial })); return value; };
  const mocks = { '@/services/feedback': require('./native-ui-fixture.cjs').fixtureModule('@/services/feedback'),
    'expo-image': { Image: 'Image' }, 'expo-image-picker': {}, 'expo-file-system/legacy': {}, 'expo-sharing': {},
    react, 'react/jsx-runtime': { jsx: element, jsxs: element },
    'react-native': { View: 'View', Pressable: 'Pressable', Modal: 'Modal', KeyboardAvoidingView: 'KeyboardAvoidingView', Platform: { OS: 'ios' }, Alert: { alert() {} } },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'expo-router': { router: { push: r => routes.push(r), replace: r => routes.push(r), back() {}, canGoBack: () => false } },
    '@/providers/auth-provider': { useAuth: () => auth },
    '@/providers/language-provider': { useLanguage: () => ({ language }) },
    '@/theme/tokens': { palette: { 'Lemon Yellow': '#F8E45C', 'Cobalt Blue': '#1734BE' }, radii: { lg: 18 }, spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } }, '@/theme/provider': { useRemyTheme: () => ({ colors: {} }) },
    '@/components/ui/icon': { Icon: 'Icon' }, '@/components/ui/core': { ...Object.fromEntries(['AppText', 'Button', 'Card', 'Chip', 'PageHeader', 'Screen'].map(k => [k, k])), uiStyles: { wrap: {} } },
    '@/components/ui/form-field': { FormField: 'FormField' },
    '@/components/brand': { Brand: 'Brand' },
    '@/components/launch/launch-context': { useLaunch: () => ({ finish() {}, play() {} }) },
    '@/components/auth-ui': { AuthAction: 'Button', AuthCheckbox: 'AuthCheckbox', AuthLink: 'Button', AuthInput: 'FormField', AuthNotice: 'AppText', AuthShell: 'Screen', AuthSocial: 'Social', PasswordRule: 'PasswordRule' },
    '@/services/google-sign-in': { googleSignInAvailable: () => !!service.beginGoogleLogin, requestGoogleIdToken: service.requestGoogleIdToken ?? (async () => null) },
    '@/services/auth': { getAuth: () => ({ registrationReferences: async () => refs, register: async () => ({ userId: user.id }), ...service }) },
    '@/components/ui/form-sheet': { FormSheet: 'FormSheet' },
    '@/services/account-service': { getAccountProfile: async () => user, updateAccountProfile: async value => value, changeAccountEmail: async () => {}, changeAccountPassword: async () => {}, exportPersonalData: async () => '{}', uploadAvatar: async () => user, removeAvatar: async () => {} },
    '@/services/auth-validation': { authErrorKey }, '@/i18n/auth': { authMessages },
    '@/services/auth-form': authForm,
    '@/services/inventory-feature': { isBackendInventoryEnabled: () => backendInventory },
    './profile-screen': { __esModule: true, default: 'ProfileScreen' },
    './email-verification-screen': { EmailVerificationFlow: 'EmailVerificationFlow' },
    '@/i18n/email-verification': require('../src/i18n/email-verification.ts'),
  };
  function load(path) {
    const exports = {};
    new Function('require', 'exports', ts.transpileModule(fs.readFileSync(path, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText)(id => { assert.ok(mocks[id], id); return mocks[id]; }, exports);
    return exports.default;
  }
  const Form = load('src/screens/auth-screen.tsx');
  const Profile = load('src/screens/profile-screen.tsx');
  const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : !tree || typeof tree !== 'object' ? [] : [tree, ...nodes(tree.props?.children)];
  const render = (profile = false) => { cursor = 0; return nodes(profile ? Profile() : Form({ signup })); };
  const find = (type, label) => render().find(n => n.type === type && n.props.label === label);
  return { auth, routes, render, flush: () => { while (effects.length) effects.shift()(); },
    change: (key, value) => find('FormField', authMessages[language][key]).props.onChangeText(value),
    press: key => find('Button', authMessages[language][key]).props.onPress(),
    fill: input => Object.entries(input).forEach(([k, v]) => k === 'consent' ? render().find(n => n.type === 'AuthCheckbox')?.props.onChange(v) : find('FormField', authMessages[language][k])?.props.onChangeText(v)),
  };
}

for (const language of ['en', 'ar']) {
  test('Google cancellation clears loading and shows feedback in ' + language, async () => {
    let finish;
    const h = screenHarness({ language, service: { beginGoogleLogin: () => new Promise(resolve => { finish = resolve; }) } });
    const social = () => h.render().find(n => n.type === 'Social').props;
    social().onGoogle();
    assert.equal(social().busy, true);
    finish({ nonce: 'test', challenge: 'test' });
    await tick();
    assert.equal(social().busy, false);
    assert.ok(h.render().some(n => n.type === 'AppText' && String(n.props.children).includes(language === 'ar' ? 'لم يكتمل اختيار' : 'Google account selection did not finish')));
    assert.deepEqual(h.routes, []);
  });
}

test('login validates, masks password, prevents duplicate requests, clears password and replaces with Home', async () => {
  let calls = 0, complete;
  const h = screenHarness();
  h.auth.loginWithResult = async input => { calls++; assert.deepEqual(input, { identifier: user.email, password: valid.password }); return new Promise(r => { complete = r; }); };
  h.press('login'); await tick(); assert.equal(calls, 0);
  assert.ok(h.render().some(n => n.props.error === authMessages.en.identifierInvalid));
  h.fill(valid);
  assert.equal(h.render().find(n => n.props.label === authMessages.en.password).props.password, true);
  h.press('login'); h.press('wait'); assert.equal(calls, 1);
  assert.ok(h.render().find(n => n.type === 'Button' && n.props.label === authMessages.en.wait).props.disabled);
  complete({ ok: true }); await tick();
  assert.deepEqual(h.routes, ['/']);
  assert.equal(h.render().find(n => n.props.label === authMessages.en.password).props.value, '', 'successful login clears the password');
});

test('failed login stays on form and shows verification guidance without raw backend errors', async () => {
  const h = screenHarness();
  h.auth.loginWithResult = async () => { h.auth.error = 'verifyFirst'; return { ok: false, reason: 'failed', error: 'verifyFirst' }; };
  h.fill(valid); h.press('login'); await tick();
  assert.equal(h.routes.length, 0);
  assert.ok(h.render().some(n => n.props.children === authMessages.en.verifyFirst));
  assert.equal(h.render().find(n => n.props.label === authMessages.en.password).props.value, valid.password, 'failed login preserves the password for correction or retry');
});

test('signup validates required account fields, sends username and phone, then shows verification without logging in', async () => {
  let input, loginCalls = 0;
  const h = screenHarness({ signup: true, service: { register: async value => { input = value; return { userId: user.id }; } } });
  h.auth.loginWithResult = async () => { loginCalls++; return { ok: true }; };
  h.render(); h.flush(); await tick();
  h.press('signup'); assert.equal(input, undefined);
  h.fill(valid); h.press('signup'); await tick();
  assert.deepEqual(input, { name: 'Test User', username: valid.username, phoneNumber: valid.phoneNumber, email: valid.email, password: valid.password, languageCode: 'en' }); assert.equal(loginCalls, 0);
  const flow = h.render().find(n => n.type === 'EmailVerificationFlow');
  assert.deepEqual(flow.props.start, { origin: 'signup', email: valid.email }); assert.deepEqual(h.routes, []);
  assert.equal(flow.props.takePassword(), valid.password); assert.equal(flow.props.takePassword(), null, 'handed over once');
});

test('signup handles duplicate emails with friendly guidance', async () => {
  const h = screenHarness({ signup: true, service: {
    register: async () => { throw { codes: ['EMAIL_ALREADY_REGISTERED'] }; },
  } });
  h.render(); h.flush(); await tick();
  h.fill(valid); h.press('signup'); await tick();
  assert.ok(h.render().some(n => n.props.children === authMessages.en.alreadyRegistered));
});

test('Profile exposes guest entry points and account identity, while Logout remains exclusive to More', async () => {
  for (const language of ['en', 'ar']) {
    const h = screenHarness({ language });
    let tree = h.render(true);
    assert.ok(tree.some(n => n.props.label === authMessages[language].login));
    assert.equal(tree.find(n => n.type === 'Screen').props.rtl, language === 'ar');
    h.auth.user = user;
    tree = h.render(true);
    assert.ok(tree.some(n => n.props.children === user.email));
    assert.equal(tree.some(n => n.props.label === authMessages[language].logout), false);
  }
  const more = fs.readFileSync('src/screens/more-screen.tsx', 'utf8');
  assert.match(more, /auth\.logout\(\)/);
  assert.match(more, /ActionConfirmDialog/);
});

test('auth store restores, logs in, clears state on logout failure, and can retry restoration', async () => {
  let loggedIn = false;
  const service = { login: async () => { loggedIn = true; }, me: async () => { if (!loggedIn) throw { code: 'NO_SESSION' }; return user; },
    logout: async () => { loggedIn = false; throw new Error('offline'); } };
  const store = new AuthStore(() => service);
  await store.restore(); assert.equal(store.getSnapshot().ready, true); assert.equal(store.getSnapshot().user, null);
  assert.equal(await store.login(valid), true); assert.deepEqual(store.getSnapshot().user, user);
  const restored = new AuthStore(() => service); await restored.restore(); assert.deepEqual(restored.getSnapshot().user, user);
  await store.logout(); assert.equal(store.getSnapshot().user, null); assert.equal(store.getSnapshot().error, 'logoutError');
  await store.restore(); assert.equal(store.getSnapshot().error, null);
});

test('returning to the app re-checks a signed-in session quietly and keeps the user through a network blip', async () => {
  let next = async () => user;
  const store = new AuthStore(() => ({ me: () => next(), logout: async () => {} }));
  await store.restore(); assert.deepEqual(store.getSnapshot().user, user);
  const busy = [];
  store.subscribe(() => busy.push(store.getSnapshot().busy));
  next = async () => { throw new Error('offline'); };
  await store.restore();
  assert.deepEqual(store.getSnapshot().user, user, 'a network error keeps the user signed in');
  assert.equal(store.getSnapshot().error, null);
  assert.ok(!busy.includes(true), 'the quiet re-check never marks auth busy, so screens keep their data');
  let release; next = () => new Promise(resolve => { release = resolve; });
  const recheck = store.restore();
  await store.logout(); // the user signs out while the re-check is still waiting
  release(user); await recheck;
  assert.equal(store.getSnapshot().user, null, 'a late answer never signs a signed-out user back in');
  const signedOut = new AuthStore(() => ({ me: () => next() }));
  next = async () => user; await signedOut.restore();
  next = async () => { throw { code: 'NO_SESSION' }; }; await signedOut.restore();
  assert.equal(signedOut.getSnapshot().user, null, 'a real sign-out from the server still clears the user');
});

test('structured login reports why it failed while boolean login and the published state stay the same', async () => {
  const { BackendError } = require('../src/services/backend-core.ts');
  const rejecting = error => new AuthStore(() => ({ login: async () => { throw error; }, me: async () => user }));
  for (const [error, reason, key] of [
    [new BackendError('Please verify your email first', undefined, ['EMAIL_NOT_VERIFIED']), 'emailNotVerified', 'verifyFirst'],
    [new BackendError('Invalid credentials', undefined, ['INVALID_CREDENTIALS']), 'failed', 'credentials'],
    [new BackendError('Too many', undefined, ['TOO_MANY_REQUESTS']), 'failed', 'rateLimit'],
    [new BackendError('Unavailable', 503), 'failed', 'serverError'],
    [new BackendError('Backend request failed.'), 'failed', 'connectionError'],
    [{ code: 'STORAGE' }, 'failed', 'storageError'],
  ]) {
    const structured = rejecting(error), boolean = rejecting(error);
    assert.deepEqual(await structured.loginWithResult(valid), { ok: false, reason, error: key });
    assert.equal(await boolean.login(valid), false);
    assert.deepEqual(structured.getSnapshot(), { user: null, busy: false, ready: true, error: key });
    assert.deepEqual(boolean.getSnapshot(), structured.getSnapshot());
  }
  const ok = new AuthStore(() => ({ login: async () => {}, me: async () => user }));
  assert.deepEqual(await ok.loginWithResult(valid), { ok: true });
  assert.deepEqual(ok.getSnapshot(), { user, busy: false, ready: true, error: null });
});

test('a login while another is running sends nothing and neither form changes state', async () => {
  let finish, calls = 0;
  const store = new AuthStore(() => ({ login: () => { calls++; return new Promise(resolve => { finish = resolve; }); }, me: async () => user }));
  const first = store.loginWithResult(valid);
  const busy = store.getSnapshot();
  assert.deepEqual(await store.loginWithResult(valid), { ok: false, reason: 'busy' });
  assert.equal(await store.login(valid), false);
  assert.equal(store.getSnapshot(), busy);
  finish();
  assert.deepEqual(await first, { ok: true });
  assert.equal(calls, 1);
});

test('login stays usable when detached, as screens receive it, and useAuth exposes both forms', async () => {
  const { login, loginWithResult } = new AuthStore(() => ({ login: async () => {}, me: async () => user }));
  assert.equal(await login(valid), true);
  assert.deepEqual(await loginWithResult(valid), { ok: true });
  const provider = fs.readFileSync('src/providers/auth-provider.tsx', 'utf8');
  assert.match(provider, /login: store\.login, loginWithResult: store\.loginWithResult/);
});

test('signup validation enforces strength, confirmation, username and mobile formats', () => {
  assert.deepEqual(authForm.validateAuthDraft(valid, true), {});
  for (const [field, value] of Object.entries({ firstName: ' ', lastName: ' ', username: '1bad', phoneNumber: '123', password: 'short', email: 'invalid', consent: false })) assert.ok(authForm.validateAuthDraft({ ...valid, [field]: value }, true)[field], field);
  for (const password of ['lower123!', 'Uppercase!', 'NoSpecial123']) assert.ok(authForm.validateAuthDraft({ ...valid, password }, true).password);
  assert.equal(authForm.validateAuthDraft({ ...valid, identifier: 'test_user' }, false).identifier, undefined);
  assert.deepEqual(Object.keys(authMessages.en).sort(), Object.keys(authMessages.ar).sort());
  assert.equal(authForm.normalizePhone('050 123 4567', 'SA'), '+966501234567');
  assert.equal(authForm.normalizePhone('+201012345678', 'EG'), '+201012345678');
  assert.equal(authForm.normalizePhone('+966501234567', 'EG'), '');
  assert.equal(authForm.normalizeSupportedPhone('01012345678'), '+201012345678');
  assert.equal(authForm.normalizeSupportedPhone('+966501234567'), '+966501234567');
  assert.deepEqual(authForm.validateAuthDraft({ ...valid, identifier: 'test_user' }, false, 'EG'), {});
  for (const key of ['signupTitle', 'usernameInvalid', 'phoneInvalid', 'emailInvalid', 'passwordSignup']) assert.match(authMessages.ar[key], /[\u0600-\u06ff]/u, key);
});

test('signup shows the account fields required by the API and login offers reset and social affordances', () => {
  const signup = screenHarness({ signup: true }).render();
  assert.deepEqual(signup.filter(n => n.type === 'FormField').map(n => n.props.label), ['First name', 'Last name', 'Username', 'Mobile phone number', 'Email', 'Password']);
  const h = screenHarness();
  assert.ok(h.render().some(n => n.type === 'Social'));
  h.press('forgotPassword'); assert.deepEqual(h.routes, ['/forgot-password']);
});

test('normalizes Egyptian and Saudi numbers before registration', async () => {
  for (const [phoneNumber, expected] of [['01012345678', '+201012345678'], ['+966501234567', '+966501234567']]) {
    let input;
    const h = screenHarness({ signup: true, service: { register: async v => { input = v; return { userId: user.id }; } } });
    h.fill({ ...valid, phoneNumber }); h.press('signup'); await tick();
    assert.equal(input.phoneNumber, expected);
    assert.equal(input.username, valid.username);
  }
});


test('Profile does not make stale Kitchen-storage claims, in either language', () => {
  for (const language of ['en', 'ar']) {
    const h = screenHarness({ language });
    const texts = h.render(true).filter(node => node.type === 'AppText').map(node => node.props.children);
    assert(!texts.includes(authMessages[language].local));
    assert(!texts.includes(authMessages[language].backendKitchen));
  }
});

for (const language of ['en', 'ar']) {
  test('unlinked verified Google identity completes registration and restores session in ' + language, async () => {
    let registration, restores = 0;
    const h = screenHarness({ language, service: {
      beginGoogleLogin: async () => ({ nonce: 'test', challenge: 'challenge' }),
      requestGoogleIdToken: async () => 'token',
      loginWithGoogle: async () => { throw { codes: ['GOOGLE_ACCOUNT_NOT_LINKED'] }; },
      verifiedGoogleProfile: async () => ({ ...valid, existing: false }),
      registerWithGoogle: async input => { registration = input; },
    } });
    h.auth.restore = async () => { restores++; };
    h.render().find(n => n.type === 'Social').props.onGoogle();
    await tick();
    h.fill({ phoneNumber: valid.phoneNumber, consent: true });
    h.press('signup');
    await tick();
    assert.deepEqual(registration, { idToken: 'token', challenge: 'challenge', name: 'Test User',
      username: valid.username, phoneNumber: valid.phoneNumber, languageCode: language, consent: true });
    assert.equal(restores, 1);
  });
}
