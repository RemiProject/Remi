// Offline preflight. Never print OAuth identifiers, token material or input files.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const original = 'com.remi.cookbook.v4';
const signer = '5e8f16062ea3cd2c4a0d547876baa6f38cabf625';
function check(ok, message) { if (!ok) throw new Error(message); }
function verifyClients(raw, web, audiences) {
  check(/^[0-9]+-[\w-]+\.apps\.googleusercontent\.com$/.test(web) && audiences.split(',').map(x=>x.trim()).includes(web), 'Expected the original Web client in the backend audience list.');
  check(!/private_key|BEGIN .*PRIVATE KEY|client_secret|service_account/i.test(raw), 'Do not use server credentials in Android configuration.');
  let file;
  try { file = JSON.parse(raw); } catch { throw new Error('Invalid Android Firebase JSON.'); }
  const client = file?.client?.find(c=>c.client_info?.android_client_info?.package_name===original);
  check(client?.client_info?.mobilesdk_app_id && client.api_key?.some(k=>k.current_key), 'Original Android package registration missing.');
  check(web.split('-')[0]===String(file.project_info?.project_number), 'Firebase and OAuth project numbers differ.');
  const credentials = client.oauth_client ?? [];
  const android = credentials.filter(c=>c.client_type===1 && c.android_info?.package_name===original);
  const websites = credentials.filter(c=>c.client_type===3);
  check(!android.length || android.some(c=>c.android_info.certificate_hash?.replace(/:/g,'').toLowerCase()===signer), 'Exported Android OAuth certificates do not match the original development APK.');
  check(!websites.length || websites.some(c=>c.client_id===web), 'Original Web client is absent from exported Web clients.');
  return {androidCertificateListed:!!android.length, webClientListed:!!websites.length};
}
module.exports={verifyClients};
if(require.main===module) {
  try {
    const e=process.env;
    check(e.REMI_QA_ANDROID!=='1','Unset QA mode for original-package preflight.');
    const apk=process.argv[2], tools=process.argv[3];
    check(apk && tools && fs.existsSync(apk),'Pass the original APK and Android build-tools directory.');
    function tool(binary,args){
      const result=spawnSync(path.join(tools,binary),args,{encoding:'utf8',windowsHide:true, shell:false});
      check(result.status===0,'Could not verify '+binary);
      return result.stdout;
    }
    const badging=tool(process.platform==='win32'?'aapt.exe':'aapt',['dump','badging',apk]);
    check(badging.includes("package: name='"+original+"'"),'Unexpected APK identity.');
    const sig=spawnSync('java',['-jar',path.join(tools,'lib','apksigner.jar'),'verify','--print-certs',apk],{encoding:'utf8',windowsHide:true});
    check(sig.status===0 && sig.stdout.includes('certificate SHA-1 digest: '+signer),'Original development signature not verified.');
    console.log('Original package and development certificate verified.');
    const file=e.REMI_ORIGINAL_GOOGLE_SERVICES;
    check(file && fs.existsSync(file),'Original Firebase Android client file pending.');
    const report=verifyClients(fs.readFileSync(file,'utf8'),e.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID||'',e.GOOGLE_ID_TOKEN_AUDIENCES||'');
    console.log('Client preflight',report);
    check(report.androidCertificateListed && report.webClientListed,'Verify missing OAuth entries in the authorized console before live testing.');
    console.log('Exported identifiers agree. Real sign-in and push delivery still require runtime acceptance.');
  } catch (err) { console.error(err.message); process.exitCode=1; }
}
