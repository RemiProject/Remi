const { withAppBuildGradle, withMainApplication } = require('expo/config-plugins');

function insert(source, anchor, addition, marker) {
  if (source.includes(marker)) return source;
  if (!source.includes(anchor)) throw new Error('Unsupported Android template: missing ' + anchor);
  return source.replace(anchor, anchor + '\n' + addition);
}

module.exports = function withEmbeddedAndroid(config) {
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
