const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const m={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/domain/activity.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(m);
const {value,summary,parseNumber}=m;
test('missing days do not count as zero, confirmed zero counts',()=>{
 assert.equal(summary([{}, {v0:0},{v0:300}],'v0').mean,150);
 assert.equal(summary([{}],'v2').mean,undefined);
});
test('measured kilometres take precedence, never added to estimates',()=>{
 assert.deepEqual(value({v1:0,v0:1234},'v1',70),{n:0,estimated:false});
 assert.deepEqual(value({v0:1000},'v1',75),{n:.75,estimated:true});
 assert.equal(value({v0:1000},'v1'),undefined);
 assert.equal(value({v0:1000,error1:true},'v1',70),undefined);
});
test('steps do not imply active calories or food allowance',()=>{
 assert.equal(value({v0:10000},'v2',60),undefined);
 assert.equal(value({v2:0},'v2').n,0);
});
test('optional goals accept Arabic and English decimals',()=>{
 for(const v of ['','-1','Infinity','0','2e4'])assert.equal(parseNumber(v),undefined);
 assert.equal(parseNumber('٢٫٥'),2.5);
 assert.equal(parseNumber('0.2'),.2);
});
test('correction or deletion replaces the previous day',()=>{
 assert.equal(summary([{v1:2}],'v1').mean,2);
 assert.equal(summary([{v1:1}],'v1').mean,1);
 assert.equal(summary([{}],'v1').count,0);
});
test('manifest limits access to approved reads and has one privacy alias',()=>{
 const plugin=require('../plugins/activity-widget');
 const manifest={application:[{activity:[]}]};
 plugin.manifest(manifest);plugin.manifest(manifest);
 assert.deepEqual(manifest['uses-permission'].map(p=>p.$['android:name']),['STEPS','DISTANCE','ACTIVE_CALORIES_BURNED','HEALTH_DATA_IN_BACKGROUND'].map(n=>'android.permission.health.READ_'+n));
 assert.equal(manifest.application[0]['activity-alias'].length,1);
 const files={};plugin.resources((k,v)=>{files[k]=v});
 for(const key of ['motion','motion_wide'])for(const id of ['motion_a','motion_b','motion_c'])assert.ok(files['res/layout/'+key+'.xml'].includes(id));
});
test('native source contracts for aggregation, permission races and privacy',()=>{
 const native=fs.readFileSync('native-widgets/Health.kt','utf8');
 for(const key of ['STEPS_COUNT_TOTAL','ACTIVE_CALORIES_TOTAL','DISTANCE_TOTAL','inCalories?.div(1000.0)','inMeters?.div(1000.0)','ticket==Motion.epoch','c.grants()==granted','atStartOfDay(zone)','date.plusDays(1)','getExtensionVersion(34)>=20','grants!=allowed','getAppWidgetIds','remi-v4://widget-open?r=activity&w='])assert.ok(native.includes(key),key);
 assert.match(native,/backgroundSupported.*getExtensionVersion\(34\)>=13/);
 assert.ok(native.includes('!Motion.background || !c.backgroundAllowed()'));
 assert.doesNotMatch(native,/readRecords\(|https?:|Log\./);
});

test('history groups closed days by date, bounds reads and keeps retry reachable',()=>{
 const source=fs.readFileSync('native-widgets/Health.kt','utf8');
 assert.match(source,/aggregateGroupByPeriod\(query,Period.ofDays\(1\)/);
 assert.match(source,/today.toEpochDay\(\)-group.startTime.toLocalDate\(\).toEpochDay\(\)/);
 assert.match(source,/withTimeoutOrNull/);
 assert.ok(!source.includes('for(index in 0 until days)'));
 const screen=fs.readFileSync('src/app/activity.tsx','utf8');
 assert.ok(screen.includes('(linked || error) && <SigButton icon="retry"'));
 assert.ok(screen.includes('Some days could not be read'));
});
