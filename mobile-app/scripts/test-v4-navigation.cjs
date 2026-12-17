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
      '@/services/feedback':{feedback:{select(){}}},react:{useState:initial=>[initial,()=>{}],useEffect:()=>{}},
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
    assert.deepEqual(links.map(n=>n.props.children.props.children),language==='ar'?['الرئيسية','المطبخ','التغذية','المزيد']:['Home','Kitchen','Nutrition','More']);
  }
});
test('add flow separates bought food from shared shopping and local drafts', () => {
  let destination='kitchen'; const navigated=[];
  const Screen=load('src/screens/quick-add-screen.tsx', {
    '@/components/ui/signature':Object.fromEntries('AppHeader FoodThumb MethodRow ScopeChip SegmentedControl SigButton SigText SurfaceCard IconTile'.split(' ').map(k=>[k,k])),
    '@/screens/connected-ui':{useKitchenData:()=>({data:[{status:'ACTIVE',name:'Pantry',items:[{id:'1',foodName:'Oats',status:'NEEDED',quantity:'2',unit:'PIECE'},{id:'2',foodName:'Milk',status:'PURCHASED'}]}]})},'@/services/kitchen-api':{},'@/providers/auth-provider':{useAuth:()=>({user:{id:'test'}})},'@/i18n/catalog-labels':{catalogLabel:n=>n,localizedUnit:()=> 'pcs'},'@/i18n/catalog-food-names':{foodName:n=>n},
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
  const search=tree.find(n=>n.props.accessibilityLabel==='Search ingredients');
  assert(tree.some(n=>n.props.children==='Type an ingredient'));
  search.props.onPress();
  assert.deepEqual(navigated.shift(),{pathname:'/add-ingredient',params:{focus:'1'}});
  assert(!tree.some(n=>n.props.title==='Add a needed item'));
  const switchTab=label=>{
    const tabs=tree.find(n=>n.type==='SegmentedControl');
    tabs.props.onChange(tabs.props.options.find(o=>o.label===label).key);
    tree=nodes(Screen());
  };
  const row=label=>tree.find(n=>n.props.title===label);
  row('Read a receipt').props.onPress();
  row('Scan a barcode').props.onPress();
  row('Say or type a purchase').props.onPress();
  assert.deepEqual(navigated.splice(0),['/receipt','/scan',{pathname:'/receipt',params:{mode:'purchase'}}]);
  switchTab('Shopping');
  const section=tree.find(n=>n.type?.name==='ShoppingChoices');
  tree.push(...nodes(section.type(section.props)));
  assert(!row('Read a receipt'));
  assert(tree.some(n=>n.props.children==='Oats'));
  assert(tree.some(n=>Array.isArray(n.props.children)&&n.props.children.join('')==='2 pcs'));
  assert(!tree.some(n=>n.props.children==='Milk'));
  row('Add a needed item').props.onPress();
  row('Write a quick list').props.onPress();
  assert.deepEqual(navigated.splice(0),[{pathname:'/feature',params:{feature:'shopping',add:'1'}},'/quick-shopping']);
  assert(nodes(row('Write a quick list')).some(n=>n.props.label==='Private · This phone only'));
  switchTab('Recipe');
  tree.find(n=>n.props.label==='Paste a recipe link').props.onPress();
  assert.equal(navigated.shift(),'/import-recipe');
});
