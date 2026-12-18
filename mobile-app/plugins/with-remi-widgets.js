const fs = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withAppBuildGradle, withDangerousMod, withMainApplication } = require('expo/config-plugins');
const types = { ActivityTile:'النشاط', Water:'الماء', Shopping:'التسوق', Kitchen:'المطبخ', Meals:'الوجبات', Nutrition:'التغذية' };
const pkg = 'com.remi.widgets.';
module.exports = function widgets(config) {
  withAndroidManifest(config, c => {
    require('./activity-widget').manifest(c.modResults.manifest);
    const app = c.modResults.manifest.application[0];
    app.receiver ??= [];
    app.service ??= [];
    for (const name of [...Object.keys(types),'Action']) {
      if (app.receiver.some(r=>r.$['android:name']===pkg+name)) continue;
      const entry = {$:{'android:name':pkg+name,'android:exported':'false'}};
      if(name!=='Action'){
        entry.$['android:label']='@string/widget_'+name.toLowerCase();
        entry['intent-filter']=[{action:['APPWIDGET_UPDATE','TIMEZONE_CHANGED','DATE_CHANGED','TIME_SET','LOCALE_CHANGED','BOOT_COMPLETED'].map(x=>({$:{'android:name':x==='APPWIDGET_UPDATE'?'android.appwidget.action.'+x:'android.intent.action.'+x}}))}];
        entry['meta-data']=[{$:{'android:name':'android.appwidget.provider','android:resource':'@xml/widget_'+name.toLowerCase()}}];
      }
      app.receiver.push(entry);
    }
    if(!app.service.some(s=>s.$['android:name']===pkg+'WidgetJob'))
      app.service.push({$:{'android:name':pkg+'WidgetJob','android:permission':'android.permission.BIND_JOB_SERVICE','android:exported':'false'}});
    return c;
  });
  withMainApplication(config,c=>{
    const src=c.modResults.contents;
    if(!src.includes('RemiWidgetPackage')){
      const next=src.replace(/PackageList\(this\)\.packages\.apply\s*\{/, '$&\n              add(com.remi.widgets.RemiWidgetPackage())');
      if(next===src) throw Error('React package list not found');
      c.modResults.contents=next;
    }
    const recover='com.remi.widgets.Tiles.recover(this)';
    if(!c.modResults.contents.includes(recover))c.modResults.contents=c.modResults.contents.replace('super.onCreate()', 'super.onCreate()\n    '+recover);
    const changed='super.onConfigurationChanged(newConfig)';
    const callback='com.remi.widgets.Tiles.configurationChanged(this, newConfig)';
    if(!c.modResults.contents.includes(changed)) throw Error('Application configuration callback missing');
    if(!c.modResults.contents.includes(callback)) c.modResults.contents=c.modResults.contents.replace(changed,changed+'\n    '+callback);
    return c;
  });
  if(config.android?.package==='com.remi.cookbook.v4.phasezero')withAppBuildGradle(config,c=>{
    const runner="android.defaultConfig.testInstrumentationRunner = 'com.remi.widgets.test.WidgetReplay'";
    if(!c.modResults.contents.includes(runner))c.modResults.contents+='\n'+runner+'\n';
    return c;
  });
  return withDangerousMod(config,['android',async c=>{
    const main=path.join(c.modRequest.platformProjectRoot,'app/src/main');
    function put(file,data){
      const full=path.join(main,file);
      fs.mkdirSync(path.dirname(full),{recursive:true});
      fs.writeFileSync(full,data);
    }
    const root=path.join(c.modRequest.projectRoot,'native-widgets');
    if(c.android.package==='com.remi.cookbook.v4.phasezero'){
      for(const file of fs.readdirSync(path.join(root,'androidTest')).filter(f=>f.endsWith('.kt')))
        put('../androidTest/java/com/remi/widgets/test/'+file,fs.readFileSync(path.join(root,'androidTest',file)));
    }
    for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.kt')))
      put('java/com/remi/widgets/'+file,fs.readFileSync(path.join(root,file),'utf8').replaceAll('APP_NAMESPACE',c.android.package));
    for(const ar of [false,true]){
      const labels=Object.entries(types).map(([k,v])=>'<string name="widget_'+k.toLowerCase()+'">'+(ar?'ريمي · '+v:'Remi '+(k==='ActivityTile'?'Activity':k))+'</string>').join('\n');
      const hints=Object.keys(types).map((k,i)=>'<string name="preview_'+k.toLowerCase()+'">'+(ar?['نشاط اليوم','سجّل كوب ماء','قائمة التسوق','تنبيهات المطبخ','خطة اليوم','تقدّم اليوم']:['Daily activity','Log a glass','Check your list','Stock alerts','Daily plan','Daily progress'])[i]+'</string>').join('');
      put('res/values'+(ar?'-ar':'')+'/widget_labels.xml','<resources>'+hints+labels+'<string name="widget_start">'+(ar?'افتح إعدادات الأدوات':'Open widget settings')+'</string></resources>');
    }
    const photos=fs.readFileSync(path.join(c.modRequest.projectRoot,'src/data/food-images.ts'),'utf8');
    const map={};
    for(const [,key,file] of photos.matchAll(/"([^"]+)": require\('.*?food\/recipes\/([a-z0-9-]+\.webp)'\)/g))map[key]=file;
    put('assets/remi_catalog.json',JSON.stringify(map));
    for(const type of Object.keys(types)){
      const key='widget_'+type.toLowerCase();
      put('res/xml/'+key+'.xml',`<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
        android:minWidth="204dp" android:minHeight="156dp" android:minResizeWidth="148dp" android:minResizeHeight="152dp"
        android:targetCellWidth="4" android:targetCellHeight="2" android:updatePeriodMillis="1800000"
        android:initialLayout="@layout/idle_${type.toLowerCase()}" android:previewLayout="@layout/preview_${type.toLowerCase()}"
        android:resizeMode="horizontal|vertical" android:widgetCategory="home_screen"/>`);

    }
    // Picker sample photos: featured lunch, then breakfast and dinner, matching the sample names.
    for(const [i,file] of ['eg-koshari','eg-ful-medames','eg-kebab'].entries()){
      put('res/drawable-nodpi/sig_example_photo'+i+'.webp',fs.readFileSync(path.join(c.modRequest.projectRoot,'assets/food/recipes/'+file+'.webp')));
    }
    require('./widget-layouts')(put);
    require('./activity-widget').resources(put);
    return c;
  }]);
};
