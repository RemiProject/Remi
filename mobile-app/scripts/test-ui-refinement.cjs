const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const path = require('node:path');
const src = f => path.join(__dirname, '..', 'src', f);
const source = f => fs.readFileSync(src(f), 'utf8');

test('English and Arabic exported dictionaries have the same nested keys and value types', () => {
  let checked = 0;
  function compare(en, ar, label) {
    assert.equal(typeof ar, typeof en, label);
    if (Array.isArray(en)) return assert.ok(Array.isArray(ar) && (!en.length || ar.length), label);
    if (!en || typeof en !== 'object') return;
    if ('one' in en && 'other' in en && Object.keys(en).length === 2) {
      for (const form of new Intl.PluralRules('ar').resolvedOptions().pluralCategories) assert.ok(ar[form], label + '.' + form);
      return;
    }
    assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort(), label);
    for (const key of Object.keys(en)) compare(en[key], ar[key], label + '.' + key);
  }
  for (const file of fs.readdirSync(src('i18n')).filter(f => f.endsWith('.ts') && !f.startsWith('.'))) {
    for (const [name, value] of Object.entries(require(src('i18n/' + file)))) {
      if (!value || typeof value !== 'object' || !('en' in value || 'ar' in value)) continue;
      compare(value.en, value.ar, file + '.' + name);
      checked++;
    }
  }
  assert.ok(checked >= 20, 'Expected bilingual resource exports');
});

test('semantic text pairs meet 4.5:1 in both themes and controls keep practical minimums', () => {
  const tokens = {};
  const code = ts.transpileModule(source('theme/tokens.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('exports', 'require', code)(tokens, () => ({ Platform: { OS: 'android' } }));
  function luminance(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  for (const [mode, t] of Object.entries(tokens.themes)) {
    for (const [fg, bg] of [
      ['text', 'background'], ['textSecondary', 'surface'], ['textSubtle', 'surface'],
      ['onPrimary', 'primary'], ['selectedText', 'selectedSurface'], ['placeholder', 'inputSurface'],
      ['disabledText', 'disabledSurface'], ['warningText', 'warningSurface'], ['errorText', 'errorSurface'],
      ['successText', 'successSurface'], ['text', 'modalSurface'], ['accentText', 'background'],
    ]) {
      const [light, dark] = [luminance(t[fg]), luminance(t[bg])].sort((a,b) => b - a);
      assert.ok((light + 0.05) / (dark + 0.05) >= 4.5, [mode, fg, bg].join(' '));
    }
  }
  assert.ok(tokens.layout.minTouchTarget >= 48 && tokens.layout.fieldHeight >= 48);
});

test('navigation insets, keyboard dismissal and Arabic direction remain explicit', () => {
  const tabs = source('app/(tabs)/_layout.tsx');
  assert.match(tabs, /insets\.top/);
  assert.match(tabs, /keyboardUp \? 'none'/);
  assert.match(tabs, /direction: 'ltr'.*flexDirection: ar \? 'row-reverse' : 'row'/);
  assert.match(source('components/auth-ui.tsx'), /SafeAreaView edges=\{\['top', 'bottom'/);
  assert.match(source('components/kitchen/kitchen-scene.tsx'), /insets\.bottom/);
});

test('Arabic inventory and expiry counts retain dual, few and many forms', () => {
  const { ar, en } = require(src('i18n/kitchen-scene.ts')).kitchenSceneMessages;
  assert.equal(ar.items(0), 'فارغ');
  assert.equal(ar.items(2), 'عنصران');
  assert.match(ar.items(10), / عناصر$/);
  assert.match(ar.items(11), / عنصرًا$/);
  assert.match(ar.items(100), / عنصر$/);
  assert.equal(ar.days(2), 'يومان');
  assert.equal(ar.batches(2), 'دفعتان');
  assert.match(ar.days(3), / أيام$/);
  assert.match(ar.days(21), / يومًا$/);
  assert.equal(en.items(1), '1 item');
  const receipt = require(src('i18n/receipt-review.ts')).receiptReviewCopy.ar;
  for (const count of [1, 2, 10, 11, 100]) {
    for (const key of ['added', 'addAll', 'needAmount', 'found', 'missing'])
      assert.ok(receipt[key](count).includes(count.toLocaleString('ar')), key);
  }
  assert.ok(source('components/bloom/today-view.tsx').includes("'\\u2066' + row.value + '\\u2069'"));
});

test('support forms reveal each focused input above the Android keyboard', () => {
  const form = source('screens/support-form-screen.tsx');
  const layout = source('components/help/help-ui.tsx');
  assert.equal((form.match(/onFocus=\{revealInput\}/g) ?? []).length, 3);
  assert.match(form, /keyboardDidShow/);
  assert.match(form, /scrollResponderScrollNativeHandleToKeyboard\(input, top \+ spacing\.xl, true\)/);
  assert.match(form, /subscription\.remove\(\)/);
  assert.match(layout, /<Screen [^>]+scrollRef=\{scrollRef\}/);
});

test('support images require private ticket support and replies carry a retry ID', () => {
  const form = source('screens/support-form-screen.tsx');
  const inbox = source('screens/support-requests-screen.tsx');
  const preflight = form.indexOf('query SupportAvailable');
  assert.ok(preflight >= 0 && form.indexOf("uploadKitchenImage(attachment, 'SUPPORT')") > preflight);
  assert.match(form, /key=\{useKitchenIdentity\(\)\}/);
  assert.match(inbox, /key=\{useKitchenIdentity\(\)\}/);
  assert.match(inbox, /messageId:\$messageId/);
  assert.match(inbox, /messages \{ id body createdAt fromSupport \}/);
});

test('switching intake mode does not reuse dictation in a receipt or carry a photo across accounts', () => {
  const receipt = source('screens/intake-receipt-screen.tsx');
  const key = receipt.split('<ReceiptBody key={')[1].split(' />')[0];
  assert.ok(key.includes('user?.id'));
  assert.ok(key.includes("mode === 'purchase'"));
});

test('planner keeps a Monday week through leap day, DST and New Year, rejects invalid deep links',()=>{
  const {calendarWeek,validPlanDay}=require(src('domain/planner-week.ts'));
  assert.equal(validPlanDay('2024-02-29'),true);
  for(const value of ['2025-02-29','2026-04-31','2026-00-15',null, ['2026-04-01']])assert.equal(validPlanDay(value),false);
  for(const day of ['2024-02-29','2026-04-24','2026-10-30','2027-01-01']){
    const week=calendarWeek(day);
    assert.equal(new Set(week).size,7);
    assert.ok(week.includes(day));
    for (const d of week)assert.deepEqual(calendarWeek(d),week);
  }
  assert.equal(calendarWeek('2027-01-01')[0],'2026-12-28');
});

test('planner distinguishes missing data from an empty week and scales complete per-serving estimates',()=>{
  const {readWeek,plannedEnergy}=require(src('domain/planner-week.ts'));
  assert.throws(()=>readWeek(null));
  assert.deepEqual(readWeek([]),{meals:[],incomplete:false});
  const meal={id:'a',recipeId:'r',recipeName:'Recipe',mealDate:'2026-12-14',mealType:'LUNCH',servings:'1.5'};
  assert.equal(readWeek([null,{meals:[null,meal]}]).meals.length,1);
  assert.equal(readWeek([{meals:[null,meal]}]).incomplete,true);
  assert.equal(plannedEnergy([meal],[]),null);
  const recipe={id:'r',nutrition:{countedIngredients:1,totalIngredients:2,calories:300}};
  assert.equal(plannedEnergy([meal],[recipe]),null);
  recipe.nutrition.countedIngredients=2;
  assert.equal(plannedEnergy([meal],[recipe]),450);
  assert.equal(plannedEnergy([{...meal,servings:'bad'}],[recipe]),null);
});

test('meal editor accepts the exact decimals from the shared stepper without rounding invalid portions',()=>{
  const {planServings}=require(src('domain/planner-week.ts'));
  const {addFoodQuantity}=require(src('services/backend-add-food.ts'));
  for (const [input,expected] of [['3.25','3.25'],['٢','2'],['١٫٥','1.5'],['0.01','0.01'],['999.99','999.99'],['0.001',null],['1000',null]]) {
    assert.equal(planServings(addFoodQuantity(input)),expected);
  }
  assert.equal(planServings(null),null);
});
