const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const nodes = tree => !tree || typeof tree !== 'object' ? [] : Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...nodes(tree.props?.children)];
function load(file, mocks) {
  const result = {};
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX} }).outputText;
  new Function('require','exports',source)(id => id in mocks ? mocks[id] : require(id),result);
  return result.default;
}
test('meal planning is a registered destination alongside the other everyday tabs', () => {
  for (const language of ['en','ar']) {
    const Screen = load('src/app/(tabs)/_layout.tsx', {
      react:{useState:initial=>[initial,()=>{}]},
      'react-native':{View:'View'},
      'expo-router':{Redirect:'Redirect',usePathname:()=>'/plan'},
      'expo-router/ui':Object.fromEntries(['Tabs','TabList','TabTrigger','TabSlot'].map(v=>[v,v])),
      'react-native-safe-area-context':{SafeAreaView:'SafeAreaView',useSafeAreaInsets:()=>({top:54,bottom:34})},
      '@/components/ui/core':{BottomNavigationInsetProvider:'Provider'},
      '@/components/kitchen/pixel':{KITCHEN:{wall:'#fff'}},
      '@/components/navigation-tab-button':{TabButton:'TabButton'},
      '@/theme/provider':{useRemyTheme:()=>({colors:{}})},
      '@/providers/language-provider':{useLanguage:()=>({language})},
      '@/providers/auth-provider':{useAuth:()=>({user:{id:'test'}})},
      '@/providers/onboarding-provider':{useOnboarding:()=>({status:'ready',record:{}})},
    });
    const links=nodes(Screen()).filter(n=>n.type==='TabTrigger');
    assert.deepEqual(links.map(n=>n.props.href),['/','/kitchen','/plan','/nutrition','/more']);
    assert.equal(links.find(n=>n.props.href==='/plan').props.children.props.children,language==='ar'?'الخطة':'Plan');
  }
});
test('add flow separates bought food from shared shopping and local drafts', () => {
  let destination='kitchen'; const navigated=[];
  const Screen=load('src/screens/quick-add-screen.tsx', {
    react:{useState:()=>[destination,v=>destination=v]},
    'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},
    'expo-router':{router:{replace:v=>navigated.push(v),back:()=>{},canGoBack:()=>false}},
    '@/components/ui/core':Object.fromEntries(['ActionRow','AppText','Button','Card','PageHeader','Screen','TextTabs'].map(v=>[v,v])),
    '@/providers/language-provider':{useLanguage:()=>({language:'en'})},
    '@/theme/provider':{useRemyTheme:()=>({colors:{}})},
  });
  let tree=nodes(Screen());
  assert(tree.some(n=>n.props.title==='Type an ingredient'));
  assert(!tree.some(n=>n.props.title==='Add a needed item'));
  tree.find(n=>n.type==='TextTabs').props.onChange('shopping');
  tree=nodes(Screen());
  assert(!tree.some(n=>n.props.title==='Scan a receipt'));
  const shared=tree.find(n=>n.props.title==='Add a needed item');
  shared.props.onPress();assert.equal(navigated[0].params.feature,'shopping');assert.equal(navigated[0].params.add,'1');
  assert(tree.some(n=>n.props.subtitle==='Private local draft. Not shared with your household.'));
});
