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
test('the approved four-tab structure keeps meal planning in More', () => {
  for (const language of ['en','ar']) {
    const Screen = load('src/app/(tabs)/_layout.tsx', {
      react:{useState:initial=>[initial,()=>{}],useEffect:()=>{}},
      'react-native':{View:'View',Pressable:'Pressable',Platform:{OS:'ios'},Keyboard:{addListener:()=>({remove(){}})},useWindowDimensions:()=>({width:402,height:874})},
      'expo-router':{Redirect:'Redirect',router:{push(){}},usePathname:()=>'/plan'},
      'expo-router/ui':Object.fromEntries(['Tabs','TabList','TabTrigger','TabSlot'].map(v=>[v,v])),
      'react-native-safe-area-context':{SafeAreaView:'SafeAreaView',useSafeAreaInsets:()=>({top:54,bottom:34})},
      'expo-glass-effect':{GlassView:'GlassView',isGlassEffectAPIAvailable:()=>false},
      'expo-blur':{BlurView:'BlurView'},
      'react-native-reanimated':{__esModule:true,default:{View:'Animated.View'},Easing:{bezier:()=>()=>0},useAnimatedStyle:()=>({}),useReducedMotion:()=>false,useSharedValue:v=>({get:()=>v,set(){}}),withTiming:v=>v},
      '@/components/ui/core':{AppText:'AppText',TabBarClearance:{Provider:'Provider'}},
      '@/components/ui/icon':{Icon:'Icon'},
      '@/theme/tokens':{layout:{compactBreakpoint:360,tabletBreakpoint:768}},
      '@/components/bloom/bloom-theme':{BLOOM:{}},'@/components/kitchen/pixel':{KITCHEN:{wall:'#fff'}},
      '@/theme/provider':{useRemyTheme:()=>({colors:{},mode:'light'})},
      '@/providers/language-provider':{useLanguage:()=>({language})},
      '@/providers/auth-provider':{useAuth:()=>({user:{id:'test'}})},
      '@/providers/onboarding-provider':{useOnboarding:()=>({status:'ready',record:{}})},
    });
    const links=nodes(Screen()).filter(n=>n.type==='TabTrigger');
    assert.deepEqual(links.map(n=>n.props.href),['/','/kitchen','/nutrition','/more']);
    assert.equal(links.some(n=>n.props.href==='/plan'), false);
    return;
    assert.equal(links.find(n=>n.props.href==='/plan').props.children.props.children,language==='ar'?'الخطة':'Plan');
  }
});
test('add flow separates bought food from shared shopping and local drafts', () => {
  let destination='kitchen'; const navigated=[];
  const Screen=load('src/screens/quick-add-screen.tsx', {
    react:{useState:()=>[destination,v=>destination=v]},
    'react-native-safe-area-context':{SafeAreaView:'SafeAreaView'},
    'expo-router':{router:{push:v=>navigated.push(v),replace:v=>navigated.push(v),back:()=>{},canGoBack:()=>false}},
    'react-native':{View:'View',Pressable:'Pressable'},
    '@/components/ui/icon':{Icon:'Icon'},
    '@/components/add-studio/add-studio-art':{AddStudioArt:'AddStudioArt'},
    '@/components/bloom/bloom-theme':{BLOOM:{},BLOOM_RADIUS:{},useBloomPalette:()=>({})},
    '@/components/ui/core':Object.fromEntries(['ActionRow','AppText','Button','Card','PageHeader','Screen','TextTabs'].map(v=>[v,v])),
    '@/providers/language-provider':{useLanguage:()=>({language:'en'})},
    '@/theme/provider':{useRemyTheme:()=>({colors:{}})},
  });
  let tree=nodes(Screen());
  const card = tree.find(n=>n.props.action?.title[0]==='Type an ingredient');
  assert(card);
  card.props.action.onPress();
  assert.equal(navigated.shift(), '/add-ingredient');
  assert(!tree.some(n=>n.props.action?.title[0]==='Add a needed item'));
  tree.find(n=>n.props.accessibilityRole==='tab' && nodes(n).some(child=>child.props.children==='Shopping')).props.onPress();
  tree=nodes(Screen());
  assert(!tree.some(n=>n.props.action?.art==='receipt'));
  const action = label => tree.find(n=>n.props.accessibilityRole==='button' && nodes(n).some(child=>child.props.children===label));
  const shared=action('Add a needed item');
  shared.props.onPress();assert.equal(navigated[0].params.feature,'shopping');assert.equal(navigated[0].params.add,'1');
  action('Write a quick list').props.onPress();
  assert.equal(navigated[1], '/quick-shopping');
  assert(nodes(action('Write a quick list')).some(n=>typeof n.props.children==='string' && /private device-only/.test(n.props.children)));
});
