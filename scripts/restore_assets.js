const fs = require('fs');
const path = require('path');

const projectRoot = __dirname;
const assetsDir = path.join(projectRoot, 'assets');
const imagesDir = path.join(assetsDir, 'images');

// Ensure directories exist
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir);
}
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir);
}

// Find a source PNG file in node_modules to copy
const sourcePng = path.join(
  projectRoot,
  'node_modules',
  'expo-splash-screen',
  'plugin',
  'src',
  '__tests__',
  'fixtures',
  'icon.png'
);

const targets = [
  path.join(imagesDir, 'icon.png'),
  path.join(imagesDir, 'android-icon-foreground.png'),
  path.join(imagesDir, 'android-icon-background.png'),
  path.join(imagesDir, 'android-icon-monochrome.png'),
  path.join(imagesDir, 'favicon.png'),
  path.join(imagesDir, 'splash-icon.png'),
  path.join(assetsDir, 'expo.icon')
];

if (fs.existsSync(sourcePng)) {
  for (const target of targets) {
    console.log(`Copying source PNG to ${target}...`);
    try {
      fs.copyFileSync(sourcePng, target);
    } catch (err) {
      console.error(`Failed to copy to ${target}:`, err.message);
    }
  }
  console.log("Assets restored successfully!");
} else {
  console.error("Source PNG fixture not found in node_modules!");
}
