const { X509Certificate } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod, withMainApplication } = require('expo/config-plugins');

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
  const address = process.env.REMI_LAN_ADDRESS;
  if (!require('node:net').isIPv4(address) || !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(address))
    throw new Error('A paired private Wi-Fi IPv4 address is required');
  const host = new URL(process.env.EXPO_PUBLIC_API_URL).hostname;
  // Some Android resolvers fail AF_UNSPEC lookups on IPv4-only mDNS networks.
  // Change only the socket destination. OkHttp keeps the original TLS name, verifier and trust store.
  withMainApplication(config, mod => {
    const file = mod.modResults;
    const anchor = 'super.onCreate()';
    if (!file.contents.includes(anchor)) throw new Error('Missing Application onCreate');
    const provider = 'com.facebook.react.modules.network.OkHttpClientProvider';
    const setup = [
      provider + '.setOkHttpClientFactory {',
      '  ' + provider + '.createClientBuilder().dns(object : okhttp3.Dns {',
      '    override fun lookup(hostname: String): List<java.net.InetAddress> =',
      '      if (hostname == "' + host + '") listOf(java.net.InetAddress.getByName("' + address + '"))',
      '      else okhttp3.Dns.SYSTEM.lookup(hostname)',
      '  }).build()',
      '}',
    ].join('\n    ');
    if (!file.contents.includes(setup)) file.contents = file.contents.replace(anchor, anchor + '\n    ' + setup);
    return mod;
  });
  withAndroidManifest(config, mod => {
    const app = mod.modResults.manifest.application[0].$;
    app['android:networkSecurityConfig'] = '@xml/remi_network_security';
    app['android:usesCleartextTraffic'] = 'false';
    return mod;
  });
  return withDangerousMod(config, ['android', async mod => {
    // The Expo debug overlay would otherwise re-enable the manifest flag for Metro.
    for (const variant of ['debug', 'debugOptimized']) {
      const manifest = path.join(mod.modRequest.platformProjectRoot, 'app/src', variant, 'AndroidManifest.xml');
      if (fs.existsSync(manifest)) {
        const source = fs.readFileSync(manifest, 'utf8');
        fs.writeFileSync(manifest, source.replace(/android:usesCleartextTraffic="true"/g, 'android:usesCleartextTraffic="false"'));
      }
    }
    for (const [relative, content] of Object.entries(files)) {
      const file = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res', relative);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
    return mod;
  }]);
};
module.exports.resources = resources;
