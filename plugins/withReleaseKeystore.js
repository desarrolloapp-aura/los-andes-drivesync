const { withAppBuildGradle } = require("expo/config-plugins");

const RELEASE_CONFIG = `
        release {
            def keystorePropertiesFile = rootProject.file("keystore.properties")
            if (keystorePropertiesFile.exists()) {
                def keystoreProperties = new Properties()
                keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }`;

const RELEASE_SIGNING = `release {
            def keystorePropertiesFile = rootProject.file("keystore.properties")
            if (keystorePropertiesFile.exists()) {
                signingConfig signingConfigs.release
            } else {
                signingConfig signingConfigs.debug
            }`;

function withReleaseKeystore(config) {
  return withAppBuildGradle(config, (config) => {
    let src = config.modResults.contents;
    if (!src.includes("keystore.properties")) {
      src = src.replace(
        /keyPassword 'android'\r?\n        \}\r?\n    \}/,
        `keyPassword 'android'\n        }\n${RELEASE_CONFIG}\n    }`
      );
      src = src.replace(
        /release \{\r?\n            \/\/ Caution![\s\S]*?signingConfig signingConfigs\.debug/,
        RELEASE_SIGNING
      );
    }
    config.modResults.contents = src;
    return config;
  });
}

module.exports = withReleaseKeystore;
