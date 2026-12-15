import fs from 'fs';
import path from 'path';
import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

const artifactDir = "C:\\Users\\EVANSCO TECH\\.gemini\\antigravity-ide\\brain\\37e1daf8-d671-4d3e-948d-3e69e5df94e5";
const targetDir = "c:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\products";

const prefixes = [
  "perfume_pink",
  "yoga_mat_green",
  "desk_lamp_black",
  "watch_feature1",
  "headphones_feature1",
  "tote_feature1",
  "keyboard_feature1",
  "laptop_feature1",
  "chair_feature1",
  "drone_feature1",
  "perfume_feature1",
  "yoga_mat_feature1",
  "desk_lamp_feature1"
];

const prefixToKeyword = {
  "watch": "Luxury Automatic Mechanical",
  "headphones": "Professional Studio Over-Ear",
  "tote": "Leather Tote Handbag",
  "keyboard": "Custom Mechanical Gaming",
  "laptop": "Ultra-Thin Modern 15-inch",
  "chair": "Ergonomic Modern Office",
  "drone": "Professional Quadcopter Drone",
  "perfume": "Luxury Amber Perfume",
  "yoga_mat": "Premium Eco-Friendly Yoga Mat",
  "desk_lamp": "Minimalist LED Desk Lamp"
};

const missingVariantsConfig = {
  "perfume": { variantName: "Size", variantValue: "50ml", imagePrefix: "perfume_pink" },
  "yoga_mat": { variantName: "Color", variantValue: "Forest Green", imagePrefix: "yoga_mat_green" },
  "desk_lamp": { variantName: "Finish", variantValue: "Matte Black", imagePrefix: "desk_lamp_black" }
};

async function run() {
  const sb = getSupabase();
  const files = fs.readdirSync(artifactDir);
  const movedPaths = {};

  // Copy files
  for (const prefix of prefixes) {
    const matched = files.filter(f => f.startsWith(prefix) && f.endsWith('.png'));
    if (matched.length > 0) {
      // get the most recently generated one
      matched.sort((a, b) => {
        const tA = parseInt(a.match(/_(\d+)\.png$/)?.[1] || "0");
        const tB = parseInt(b.match(/_(\d+)\.png$/)?.[1] || "0");
        return tB - tA; // descending
      });
      const fileToCopy = matched[0];
      const src = path.join(artifactDir, fileToCopy);
      const destName = `${prefix}.png`;
      const dest = path.join(targetDir, destName);
      
      fs.copyFileSync(src, dest);
      console.log(`Copied ${fileToCopy} -> ${destName}`);
      movedPaths[prefix] = `/images/products/${destName}`;
    }
  }

  // Update DB
  const { data: products } = await sb.from('Product').select('*');
  if (!products) return;

  for (const p of products) {
    // Determine which product this is based on keyword map
    let productKey = Object.keys(prefixToKeyword).find(k => p.title.includes(prefixToKeyword[k]));
    if (!productKey) continue;

    let images = p.images ? [...p.images] : [];
    let variants = p.variants ? [...p.variants] : [];
    let modified = false;

    // Attach feature views
    const featurePrefix = `${productKey}_feature1`;
    if (movedPaths[featurePrefix] && !images.includes(movedPaths[featurePrefix])) {
      images.push(movedPaths[featurePrefix]);
      modified = true;
    }

    // Attach missing variant if applicable
    if (missingVariantsConfig[productKey]) {
      const config = missingVariantsConfig[productKey];
      const variantImgPath = movedPaths[config.imagePrefix];
      if (variantImgPath) {
        if (!images.includes(variantImgPath)) {
          images.push(variantImgPath);
          modified = true;
        }
        variants = variants.map(v => {
          if (v.name === config.variantName && v.value === config.variantValue) {
            modified = true;
            return { ...v, image: variantImgPath };
          }
          // Also set the default image for the default variant if missing
          if (v.name === config.variantName && v.value !== config.variantValue && !v.image && images[0]) {
            modified = true;
            return { ...v, image: images[0] };
          }
          return v;
        });
      }
    }

    if (modified) {
      await sb.from('Product').update({
        images,
        variants,
        updatedAt: new Date().toISOString()
      }).eq('id', p.id);
      console.log(`Updated gallery and variants for: ${p.title}`);
    }
  }
  
  console.log("DB Update Complete!");
}

run().catch(console.error);
