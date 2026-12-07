const fs = require("fs");
const path = require("path");
const {
  withAndroidStyles,
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
  withProjectBuildGradle,
} = require("expo/config-plugins");

const REMOVED = new Set([
  "android:statusBarColor",
  "android:navigationBarColor",
  "android:navigationBarDividerColor",
]);

const PROGUARD_KEEP = `
# Sign-in and notification classes that the libraries look up by name.
-keep class com.reactnativegooglesignin.** { *; }
-keep class com.google.android.gms.auth.api.signin.** { *; }
-keep class io.invertase.firebase.** { *; }
-keep class com.google.firebase.messaging.** { *; }
-keep class cl.aura.drivesync.** { *; }
`;

const INSTRUMENTATION = `
androidComponents {
    onVariants(selector().all()) { variant ->
        variant.instrumentation.transformClassesWith(
            cl.aura.gradle.EdgeToEdgeFactory,
            com.android.build.api.instrumentation.InstrumentationScope.ALL
        ) { }
        variant.instrumentation.setAsmFramesComputationMode(
            com.android.build.api.instrumentation.FramesComputationMode.COMPUTE_FRAMES_FOR_INSTRUMENTED_METHODS
        )
    }
}
`;

const REPOSITORIES = `allprojects {
  repositories {
    exclusiveContent {
      forRepository {
        maven { url = uri("\${rootProject.projectDir}/patched-maven") }
      }
      filter {
        includeModule("com.google.android.material", "material")
        includeModule("androidx.core", "core-splashscreen")
      }
    }
    google()
    mavenCentral()
    maven { url 'https://www.jitpack.io' }
  }
}`;

function withStyles(config) {
  return withAndroidStyles(config, (config) => {
    const styles = config.modResults.resources.style || [];
    for (const style of styles) {
      if (!style.item) continue;
      style.item = style.item.filter((item) => !REMOVED.has(item.$ && item.$.name));
    }
    return config;
  });
}

function withInstrumentation(config) {
  return withAppBuildGradle(config, (config) => {
    if (!config.modResults.contents.includes("EdgeToEdgeFactory")) {
      config.modResults.contents += INSTRUMENTATION;
    }
    return config;
  });
}

function withPatchedRepository(config) {
  return withProjectBuildGradle(config, (config) => {
    if (config.modResults.contents.includes("patched-maven")) return config;
    config.modResults.contents = config.modResults.contents.replace(
      /allprojects \{\s*repositories \{\s*google\(\)\s*mavenCentral\(\)\s*maven \{ url 'https:\/\/www\.jitpack\.io' \}\s*\}\s*\}/,
      REPOSITORIES
    );
    return config;
  });
}

function withMavenProperty(config) {
  return withGradleProperties(config, (config) => {
    const key = "react.internal.mavenLocalRepo";
    const item = config.modResults.find((entry) => entry.type === "property" && entry.key === key);
    if (item) item.value = "patched-maven";
    else config.modResults.push({ type: "property", key, value: "patched-maven" });
    return config;
  });
}

function withBuildSrc(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const root = config.modRequest.platformProjectRoot;
      const source = path.join(__dirname, "edge-to-edge");
      const javaDir = path.join(root, "buildSrc", "src", "main", "java", "cl", "aura", "gradle");
      fs.mkdirSync(javaDir, { recursive: true });
      fs.copyFileSync(
        path.join(source, "EdgeToEdgeFactory.java"),
        path.join(javaDir, "EdgeToEdgeFactory.java")
      );
      fs.copyFileSync(path.join(source, "build.gradle"), path.join(root, "buildSrc", "build.gradle"));
      const rules = path.join(root, "app", "proguard-rules.pro");
      const current = fs.existsSync(rules) ? fs.readFileSync(rules, "utf8") : "";
      if (!current.includes("com.reactnativegooglesignin")) {
        fs.writeFileSync(rules, `${current.trim()}\n${PROGUARD_KEEP}`);
      }
      return config;
    },
  ]);
}

function withEdgeToEdgeFix(config) {
  config = withStyles(config);
  config = withInstrumentation(config);
  config = withPatchedRepository(config);
  config = withMavenProperty(config);
  config = withBuildSrc(config);
  return config;
}

module.exports = withEdgeToEdgeFix;
