const { withAndroidManifest } = require("expo/config-plugins");

const COLOR = "com.google.firebase.messaging.default_notification_color";
const ICON = "com.google.firebase.messaging.default_notification_icon";

function withNotificationManifestFix(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    manifest.$ = manifest.$ || {};
    manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";

    const application = manifest.application && manifest.application[0];
    if (!application) return config;

    application["meta-data"] = application["meta-data"] || [];
    mark(application["meta-data"], COLOR, "@color/notification_icon_color");
    mark(application["meta-data"], ICON, "@drawable/notification_icon");
    return config;
  });
}

function mark(items, name, resource) {
  const current = items.find((item) => item.$ && item.$["android:name"] === name);
  if (current) {
    current.$["tools:replace"] = "android:resource";
    return;
  }
  items.push({
    $: {
      "android:name": name,
      "android:resource": resource,
      "tools:replace": "android:resource",
    },
  });
}

module.exports = withNotificationManifestFix;
