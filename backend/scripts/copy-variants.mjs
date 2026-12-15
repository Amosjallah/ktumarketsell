import fs from 'fs';
import path from 'path';

const artifactDir = "C:\\Users\\EVANSCO TECH\\.gemini\\antigravity-ide\\brain\\37e1daf8-d671-4d3e-948d-3e69e5df94e5";
const targetDir = "c:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\products";

fs.mkdirSync(targetDir, { recursive: true });

const files = fs.readdirSync(artifactDir);

const map = {
  watch_rosegold: "watch_rosegold.png",
  headphones_white: "headphones_white.png",
  tote_black: "tote_black.png",
  keyboard_black: "keyboard_black.png",
  laptop_grey: "laptop_grey.png",
  chair_grey: "chair_grey.png",
  drone_white: "drone_white.png"
};

files.forEach(f => {
  for (const [key, dest] of Object.entries(map)) {
    if (f.startsWith(key) && f.endsWith(".png")) {
       fs.copyFileSync(path.join(artifactDir, f), path.join(targetDir, dest));
       console.log(`Copied ${f} -> ${dest}`);
    }
  }
});
