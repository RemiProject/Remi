const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');

function settings(language, launcher){
  const slots=[], changes=[], requests=[];
  let index,state={options:{visible:true,detail:true,nutrition:true,amount:250,list:'active'}};
  const modules={
    react:{useState(initial){const key=index++;if(!(key in slots))slots[key]=initial;return [slots[key],v=>{slots[key]=v}]}},
    'react-native':{View:'View',Pressable:'Pressable'},'expo-image':{Image:'Image'},
    '@/components/ui/core':{AppText:'AppText',uiStyles:{}},'@/components/ui/icon':{Icon:'Icon'},
    '@/components/ui/signature':Object.fromEntries('SwitchRow SurfaceCard FilterChip NoteLine SegmentedControl SigButton SigText SectionLabel'.split(' ').map(v=>[v,v])),
    '@/providers/language-provider':{useLanguage:()=>({language})},
    '@/theme/provider':{useRemyTheme:()=>({colors:{},mode:'dark'})},
    '@/screens/connected-ui':{ConnectedScreen:'ConnectedScreen',useKitchenIdentity:()=>1,useKitchenData:()=>({data:[{status:'ACTIVE',id:'active',name:'Groceries'}],reload:async()=>{}})},
    'expo-router':{router:{}},'@/services/activity':{useActivity:()=>({settings:{visible:false},change:async()=>{}})},
    '@/services/kitchen-api':{},'@/domain/widget-cards':{},
    '@/services/widget-bridge':{tiles:{pin:k=>{requests.push(k);return launcher()}}},
    '@/services/android-widgets':{snapshot:()=>state,configure:async(o,l)=>{changes.push([o,l]);state={options:o}},refreshWidgets:async()=>{}},
  };
  function load(file,resolve){
    const out={};
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
    new Function('require','exports',code)(resolve,out);
    return out;
  }
  modules['@/data/widget-previews']=load('src/data/widget-previews.ts',p=>{
    assert(fs.existsSync('src/data/'+p));return p;
  });
  const Widgets=load('src/app/widgets.tsx',k=>modules[k]??require(k)).default;
  const nodes=e=>Array.isArray(e)?e.flatMap(nodes):!e?.props?[]:typeof e.type==='function'?nodes(e.type(e.props)):[e,...nodes(e.props.children)];
  return {changes,requests,render:()=>{index=0;return nodes(Widgets())}};
}
for(const lang of ['en','ar']){
  test(lang+' privacy and water controls retain unrelated settings and operate on the current account',async()=>{
    const ui=settings(lang,()=>true);
    const switches=()=>ui.render().filter(n=>n.type==='SwitchRow');
    assert.deepEqual(switches().map(n=>n.props.value),[true,true,false,true]);
    ui.render().filter(n=>n.type==='SegmentedControl')[1].props.onChange('500');
    await new Promise(r=>setImmediate(r));
    switches()[1].props.onValueChange(false);
    await new Promise(r=>setImmediate(r));
    assert.deepEqual(ui.changes[1],[{visible:true,detail:false,nutrition:true,amount:500,list:'active'},lang]);
    switches()[0].props.onValueChange(false);
    await new Promise(r=>setImmediate(r));
    assert.deepEqual(switches().map(n=>n.props.value),[false]);
    assert.equal(ui.changes[2][0].visible,false);
  });
  test(lang+' gallery requests each correct provider and never treats request as installation',()=>{
    let accepted=true;
    const ui=settings(lang,()=>accepted);
    for(const [i,name] of ['ActivityTile','Water','Shopping','Kitchen','Meals','Nutrition'].entries()){
      const tree=ui.render();
      if(i===0)assert.equal(tree.filter(n=>n.type==='Pressable').length,6);
      else assert(tree.filter(n=>n.type==='Image')[i-1].props.source.endsWith(name.toLowerCase()+'-'+lang+'-dark.webp'));
      tree.filter(n=>n.type==='Pressable')[i].props.onPress();
      assert.equal(ui.requests[i],name);
      const status=ui.render().filter(n=>n.props.accessibilityLiveRegion==='polite');
      assert.equal(status.length,1);
      const text=status[0].props.children;
      assert.match(text,accepted?/Request sent|أُرسل الطلب/:/picker|قائمة أدوات/);
      assert.doesNotMatch(text,/Added|تمت الإضافة/i);
      accepted=!accepted;
    }
  });
}
