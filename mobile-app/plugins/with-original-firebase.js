const fs = require('node:fs');
const { verifyClients } = require('../scripts/verify-unified-android.cjs');

// Config-time only. Nothing from the server environment is passed to Expo extra.
module.exports = function originalFirebase(config) {
  const file=config.android?.googleServicesFile;
  if(config.android?.package!=='com.remi.cookbook.v4' || !file || process.env.REMI_QA_ANDROID==='1')
    throw new Error('Original Firebase requires the original package and an external client file.');
  const web=process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID||'';
  verifyClients(fs.readFileSync(file,'utf8'),web,process.env.GOOGLE_ID_TOKEN_AUDIENCES||'');
  return config;
};
