const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs');
const lib={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/services/notification-target.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(lib);
const id='88c2d0fb-1aac-45d2-a4c7-45c8b212124a';
test('notification intents only accept an opaque id',()=>{
 for (const value of [null,{},'file:///private','https://example.com',id+'?token=abc']) assert.equal(lib.notificationId({notificationId:value}),null);
 assert.equal(lib.notificationId({notificationId:id,url:'https://example.com'}),id);
});
test('unsupported destinations return the inbox and never execute provider URLs',()=>{
 assert.deepEqual(lib.target({type:'https://example.com'}),lib.inbox);
 assert.equal(lib.target({type:'HYDRATION_REMINDER',url:'other'}),'/hydration');
 assert.equal(lib.target({type:'MEAL_REMINDER'}),'/plan');
 assert.equal(lib.target({type:'SHOPPING_REMINDER',sourceId:id}).params.focusList,id);
 assert.equal(lib.target({type:'EXPIRY_REVIEW',sourceId:id}).params.id,id);
});
