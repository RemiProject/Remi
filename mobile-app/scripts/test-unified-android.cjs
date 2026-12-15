const test=require('node:test'),assert=require('node:assert/strict');
const {verifyClients}=require('./verify-unified-android.cjs');
const web='123-original.apps.googleusercontent.com', name='com.remi.cookbook.v4';
const file={project_info:{project_number:'123'},client:[{
  client_info:{android_client_info:{package_name:name},mobilesdk_app_id:'test'},
  api_key:[{current_key:'placeholder'}],
  oauth_client:[{client_type:3,client_id:web},{client_type:1,android_info:{package_name:name,certificate_hash:'5e8f16062ea3cd2c4a0d547876baa6f38cabf625'}}]
}]};
test('unified Android preflight checks package, signer, project, Web client and backend audience',()=>{
 const raw=JSON.stringify(file);
 assert.deepEqual(verifyClients(raw,web,web),{androidCertificateListed:true,webClientListed:true});
 for(const wrong of [raw.replace(name,name+'.phasezero'),raw.replace('5e8f','0000'),raw.replace('123','987'),raw.replace(web,'other'),raw.replace('placeholder','private_key')])
   assert.throws(()=>verifyClients(wrong,web,web));
 assert.throws(()=>verifyClients(raw,web,'mismatched'));
});
test('missing exported OAuth clients are not verified by a package match',()=>{
 const copy=structuredClone(file);delete copy.client[0].oauth_client;
 assert.deepEqual(verifyClients(JSON.stringify(copy),web,web),{androidCertificateListed:false,webClientListed:false});
});
