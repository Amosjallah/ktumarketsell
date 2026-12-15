import fs from 'fs';
import path from 'path';

const artifactDir = "C:\\Users\\EVANSCO TECH\\.gemini\\antigravity-ide\\brain\\37e1daf8-d671-4d3e-948d-3e69e5df94e5";
const targetDir = "c:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\products";

fs.mkdirSync(targetDir, { recursive: true });

const files = fs.readdirSync(artifactDir);

const map = {
  premium_watch: "premium_watch.png",
  premium_headphones: "premium_headphones.png",
  leather_tote_bag: "leather_tote_bag.png",
  mechanical_keyboard: "mechanical_keyboard.png",
  premium_laptop: "premium_laptop.png",
  office_chair: "office_chair.png",
  drone_camera: "drone_camera.png",
  luxury_perfume: "luxury_perfume.png",
  yoga_mat: "yoga_mat.png",
  desk_lamp: "desk_lamp.png"
};

files.forEach(f => {
  for (const [key, dest] of Object.entries(map)) {
    if (f.startsWith(key) && f.endsWith(".png")) {
       fs.copyFileSync(path.join(artifactDir, f), path.join(targetDir, dest));
       console.log(`Copied ${f} -> ${dest}`);
    }
  }
});
