import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const dist=path.resolve('../mobile-app/dist');
const trace=JSON.parse(fs.readFileSync('public/trace.json'));
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:414,height:870},deviceScaleFactor:2,serviceWorkers:'block',locale:'en-US'});
const origin='http://localhost:4718';
const household={id:'00000000-0000-4000-8000-000000000090',name:'Test kitchen',timezone:'UTC'};
const me={...household,id:'00000000-0000-4000-8000-000000000092',name:'Test',languageCode:'en',email:'demo@example.invalid',emailVerifiedAt:null};
let matched=false;
await page.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST','access-control-allow-headers':'*'}});if(url.pathname.endsWith('/graphql')){
  const {query,variables}=req.postDataJSON()||{};
  console.log(query?.slice(0,35));
  let data={me,myHouseholds:[{household,role:'OWNER',joinedAt:'2026-01-01'}],recipes:{nodes:[],hasNextPage:false},inventory:{nodes:[],hasNextPage:false},notifications:[],myProfile:{dietaryPreferences:[],healthConditions:[],allergies:[]}};
  if(query?.includes('matchReceiptItems')){
   assert.deepEqual(variables.names,trace.names);
   fs.writeFileSync('public/request.json',JSON.stringify({query,variables},null,2));
   matched=true;data={matchReceiptItems:trace.result};
  }
  return route.fulfill({json:{data},headers:{'access-control-allow-origin':'*'}});
 }
 if(url.origin!==origin)return route.abort();
 let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(dist+path.sep))return route.abort();
 if(fs.existsSync(file+'.html'))file+='.html';
 if(!fs.existsSync(file))return route.abort();
 if(file.endsWith('.js')){
  let body=fs.readFileSync(file,'utf8');
  // Bootstrap a disposable session only inside the intercepted offline copy.
  body=body.replace(/explicitUrl:[^,]+,development:/g,'explicitUrl:"http://localhost:4718",development:').replace('n=JSON.parse(t)}catch{}1===n?.version&&n.backendUrl===f','n=JSON.parse(t);n.backendUrl=f}catch{}1===n?.version&&n.backendUrl===f').replace('let t=null;const n={read:async()=>t,write:async','let t=JSON.stringify({version:1,user:'+JSON.stringify(me)+',session:{accessToken:"fixture",refreshToken:"fixture",expiresAt:2100000000000}});const n={read:async()=>t,write:async');
  return route.fulfill({body,contentType:'application/javascript'});
 }
 return route.fulfill({path:file});
});
page.on('pageerror',e=>console.log(e.message.slice(0,140)));
const snap=async name=>{await page.waitForTimeout(650);await page.screenshot({path:'public/'+name+'.png'});console.log((await page.locator('body').innerText()).slice(0,520))};
try{
 page.setDefaultTimeout(30000);
 await page.goto(origin+'/receipt');await page.waitForTimeout(3200);
 await snap('capture');
 await page.getByText('Type or paste the receipt instead').click();
 const box=page.locator('textarea').first();
 // Record the web viewport at each input event for deterministic editorial timing.
 for (let i=0;i<3;i++){
  const row=trace.receipt[i];
  for(let j=1;j<=5;j++){
   await box.fill([...trace.receipt.slice(0,i),row.slice(0,Math.ceil(j*row.length/5))].join('\n'));
   await page.screenshot({path:'public/entry'+(i*5+j-1)+'.png',caret:'hide',scale:'css'});
  }
  await box.blur(); await snap('step'+i)
 }
 const button=page.getByText('Read this text',{exact:true});
 await button.scrollIntoViewIfNeeded();await box.blur();await snap('typed');
 console.log(await button.boundingBox());
 await button.click();await page.waitForTimeout(650);await snap('review');
 assert(matched);await page.getByText('Whole milk',{exact:true}).first().waitFor();
}finally{await browser.close()}


