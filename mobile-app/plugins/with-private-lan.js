const { X509Certificate } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

function resources(origin, pem) {
  if (!/^https:\/\/remi-[a-f0-9]{12}\.local:38443$/.test(origin)) throw new Error('Invalid paired LAN origin');
  const cert = new X509Certificate(pem);
  if (!cert.ca || !cert.verify(cert.publicKey) || Date.parse(cert.validTo) <= Date.now())
    throw new Error('Expected a valid dedicated LAN authority');
  // Re-encode the public certificate only, never copy a supplied bundle.
  return {
    'raw/remi_ca.pem': cert.toString(),
    'xml/remi_network_security.xml': `<network-security-config>
  <base-config cleartextTrafficPermitted="false">
    <trust-anchors><certificates src="system"/></trust-anchors>
  </base-config>
  <domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="false">${new URL(origin).hostname}</domain>
    <trust-anchors><certificates src="@raw/remi_ca"/></trust-anchors>
  </domain-config>
</network-security-config>`,
  };
}

module.exports = function withPrivateLan(config) {
  const files = resources(process.env.EXPO_PUBLIC_API_URL, fs.readFileSync(process.env.REMI_LAN_CA));
  withAndroidManifest(config, mod => {
    const app = mod.modResults.manifest.application[0].$;
    app['android:networkSecurityConfig'] = '@xml/remi_network_security';
    app['android:usesCleartextTraffic'] = 'false';
    return mod;
  });
  return withDangerousMod(config, ['android', async mod => {
    for (const [relative, content] of Object.entries(files)) {
      const file = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res', relative);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
    return mod;
  }]);
};
module.exports.resources = resources;
