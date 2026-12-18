const android = 'xmlns:android="http://schemas.android.com/apk/res/android"';
exports.manifest = m => {
  const app=m.application[0];
  m['uses-permission']??=[];
  for(const name of ['STEPS','DISTANCE','ACTIVE_CALORIES_BURNED','HEALTH_DATA_IN_BACKGROUND']){
    const key='android.permission.health.READ_'+name;
    if(!m['uses-permission'].some(p=>p.$['android:name']===key))m['uses-permission'].push({$:{'android:name':key}});
  }
  const target='com.remi.widgets.HealthNotice';
  if(app.activity.some(x=>x.$['android:name']===target))return;
  app.activity.push({$:{'android:name':target,'android:exported':'true'}});
  (app['activity-alias']??=[]).push({$:{'android:name':target+'Usage','android:targetActivity':target,'android:exported':'true','android:permission':'android.permission.START_VIEW_PERMISSION_USAGE'},
    'intent-filter':[{action:[{$:{'android:name':'android.intent.action.VIEW_PERMISSION_USAGE'}}],category:[{$:{'android:name':'android.intent.category.HEALTH_PERMISSIONS'}}]}]});
};
exports.resources = put => {
  for(const [mode,color] of [['dark','#111A38'],['light','#EEF3FF']])
    put('res/drawable/motion_'+mode+'.xml',`<shape ${android}><solid android:color="${color}"/><corners android:radius="26dp"/></shape>`);
  for(const wide of [false,true]){
    const text=(id,value,size,color,cell=false)=>`<TextView android:id="@+id/motion_${id}" android:layout_width="${cell&&wide?'0dp':'match_parent'}" android:layout_height="${!cell?'wrap_content':wide?'match_parent':'0dp'}" android:layout_weight="${cell?1:0}" android:gravity="center" android:text="${value}" android:textStyle="bold" android:textSize="${size}sp" android:textColor="${color}" android:maxLines="2" android:autoSizeTextType="uniform" android:autoSizeMinTextSize="11sp" android:autoSizeMaxTextSize="${size}sp"/>`;
    const xml=`<LinearLayout ${android} android:id="@+id/motion_root" android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="vertical" android:padding="10dp" android:background="@drawable/motion_light">
      ${text('title','@string/widget_activitytile',15,'#182044')}
      <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="${wide?'horizontal':'vertical'}">
        ${text('a','—',36,'#2448BB',true)}${text('b','—',24,'#006749',true)}${text('c','—',24,'#993705',true)}
      </LinearLayout></LinearLayout>`;
    put('res/layout/motion'+(wide?'_wide':'')+'.xml',xml);
    if(!wide)put('res/layout/idle_activitytile.xml',xml);
    else put('res/layout/preview_activitytile.xml',xml.replace('text="—"','text="@string/activity_steps"').replace('text="—"','text="@string/activity_distance"').replace('text="—"','text="@string/activity_burn"'));
  }
  for(const ar of [true,false]){
    const labels=ar?['خطوات','كم','سعرة نشطة']:['Steps','km','Active kcal'];
    put('res/values'+(ar?'-ar':'')+'/motion.xml','<resources>'+['steps','distance','burn'].map((x,i)=>'<string name="activity_'+x+'">'+labels[i]+'</string>').join('')+'</resources>');
  }
};
