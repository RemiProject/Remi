const fs = require('node:fs');
const path = require('node:path');
const { withMainActivity, withAppBuildGradle, withMainApplication } = require('expo/config-plugins');

function insert(source, anchor, addition, marker) {
  if (source.includes(marker)) return source;
  if (!source.includes(anchor)) throw new Error('Unsupported Android template: missing ' + anchor);
  return source.replace(anchor, anchor + '\n' + addition);
}

module.exports = function withEmbeddedAndroid(config) {
  withMainActivity(config, mod => {
    const file = mod.modResults;
    const anchor = '          ){})';
    if (!file.contents.includes('ReactActivityOwner.resume')) {
      if (!file.contents.includes(anchor)) throw new Error('Unsupported React activity delegate');
      file.contents = file.contents.replace(anchor, `          ) {
            override fun onResume() {
              super.onResume()
              ReactActivityOwner.resume(this@MainActivity)
            }

            override fun onPause() {
              // Only gate the RN delegate. Android and Expo still receive every pause.
              if (ReactActivityOwner.release(this@MainActivity)) {
                super.onPause()
              } else {
                android.util.Log.i("RemiLifecycle", "Skipped unmatched React delegate pause")
              }
            }

            override fun onDestroy() {
              ReactActivityOwner.release(this@MainActivity)
              super.onDestroy()
            }
          })`);
    }
    const source = path.join(__dirname, 'ReactActivityOwner.java');
    const output = path.join(path.dirname(file.path), 'ReactActivityOwner.java');
    const namespace = file.contents.match(/^package ([a-zA-Z0-9_.]+)/m)?.[1];
    if (!namespace) throw new Error('Missing Android namespace');
    if (namespace === 'com.remi.cookbook.v4') fs.copyFileSync(source, output);
    else fs.writeFileSync(output, fs.readFileSync(source, 'utf8').replace(/^package [^;]+;/, 'package ' + namespace + ';'));
    return mod;
  });
  withAppBuildGradle(config, mod => {
    const file = mod.modResults;
    file.contents = insert(file.contents, 'react {', `    if (project.hasProperty("remiEmbedded")) {
        debuggableVariants = []
    }`, 'project.hasProperty("remiEmbedded")) {');
    file.contents = insert(file.contents, '    defaultConfig {', `        buildConfigField "boolean", "REMI_EMBEDDED", project.hasProperty("remiEmbedded").toString()`, 'REMI_EMBEDDED');
    file.contents = insert(file.contents, '    defaultConfig {', `        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=240"
            }
        }`, 'CMAKE_OBJECT_PATH_MAX=240');
    return mod;
  });
  return withMainApplication(config, mod => {
    const file = mod.modResults;
    file.contents = insert(file.contents, 'context = applicationContext,',
      '      useDevSupport = BuildConfig.DEBUG && !BuildConfig.REMI_EMBEDDED,', 'BuildConfig.REMI_EMBEDDED');
    return mod;
  });
};
