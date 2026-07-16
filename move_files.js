const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'drive-sync');
const destDir = __dirname;

if (fs.existsSync(srcDir)) {
  const items = fs.readdirSync(srcDir);
  for (const item of items) {
    const srcPath = path.join(srcDir, item);
    const destPath = path.join(destDir, item);
    console.log(`Moving ${srcPath} to ${destPath}...`);
    try {
      fs.renameSync(srcPath, destPath);
    } catch (err) {
      if (err.code === 'EXDEV') {
        // Fallback for cross-device moves
        fs.cpSync(srcPath, destPath, { recursive: true });
        fs.rmSync(srcPath, { recursive: true, force: true });
      } else {
        console.error(`Failed to move ${item}:`, err.message);
      }
    }
  }
  // Try to remove srcDir
  try {
    fs.rmSync(srcDir, { recursive: true, force: true });
    console.log("Cleaned up drive-sync folder");
  } catch (err) {
    console.error("Failed to remove drive-sync folder:", err.message);
  }
} else {
  console.log("drive-sync folder not found");
}
