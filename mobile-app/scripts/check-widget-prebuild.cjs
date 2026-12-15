// Run after Expo prebuild, before the embedded Android build.
const fs=require('node:fs'), assert=require('node:assert/strict');
const root='android/app/src/main/';
const read=p=>fs.readFileSync(root+p,'utf8');
const manifest=read('AndroidManifest.xml');
for(const provider of ['Shopping','Water','Kitchen','Meals','Nutrition','Action']){
  const tag=manifest.match(new RegExp('<receiver[^>]*com.remi.widgets.'+provider+'[^>]*>'))?.[0];
  assert.match(tag??'',/android:exported="false"/);
  if(provider==='Action')continue;
  const name=provider.toLowerCase();
  const meta=read('res/xml/widget_'+name+'.xml');
  assert.match(meta,/horizontal\|vertical/);
  assert.match(meta,/home_screen/);
  assert.match(read('res/layout/bento_'+name+'.xml'),/widget_root/);
  for(const lang of ['','-ar'])assert.ok(read('res/values'+lang+'/widget_labels.xml').includes('widget_'+name));
}
assert.ok(manifest.includes('android.permission.BIND_JOB_SERVICE'));
assert.ok(read('java/com/remi/widgets/WidgetJob.kt').includes('HeadlessJsTaskConfig'));
assert.ok(read('java/com/remi/widgets/Tiles.kt').includes('FLAG_IMMUTABLE'));
assert.ok(Object.keys(JSON.parse(read('assets/remi_catalog.json'))).length>0);
console.log('Verified five launcher registrations, private actions, localized layouts and headless job');

const layouts=fs.readdirSync(root+'res/layout').filter(f=>/^(bento|idle|preview)_/.test(f));
const xml=layouts.map(f=>read('res/layout/'+f)).join('\n');
for(const kotlin of fs.readdirSync(root+'java/com/remi/widgets').filter(f=>f.endsWith('.kt'))){
  for(const [,name] of read('java/com/remi/widgets/'+kotlin).matchAll(/R\.id\.(widget_\w+)/g))
    assert.ok(xml.includes('@+id/'+name+'"'),name+' missing from generated layouts');
}
for(const type of ['water','shopping','kitchen','meals','nutrition']){
  assert.match(read('res/layout/preview_'+type+'.xml'),/sig_.*_name/);
  for(const suffix of ['','_dark']){
    const small=type==='water'?'compact':type+'_small';
    for(const variant of ['bento_'+type,'bento_'+small,'idle_'+type])
      assert.match(read('res/layout/'+variant+suffix+'.xml'),/widget_root/);
  }
}
