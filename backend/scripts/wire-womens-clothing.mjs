import fs from 'fs';
import path from 'path';
import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

const artifactDir = "C:\\Users\\EVANSCO TECH\\.gemini\\antigravity-ide\\brain\\37e1daf8-d671-4d3e-948d-3e69e5df94e5";
const targetDir = "c:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\products";

const updates = [
  { match: "Luxury Satin Pajama Robe Set%", premiumValue: "2-Piece Set", premiumPrefix: "womens_pajama_feature" },
  { match: "High-Waisted Seamless Workout Leggings%", baseValue: "7/8 Length", mainPrefix: "womens_leggings_main" },
  { match: "Classic Straight Leg Denim Jeans%", baseValue: "Light Wash", premiumValue: "Vintage Blue", mainPrefix: "womens_jeans_main", premiumPrefix: "womens_jeans_vintage" },
  { match: "Tailored Professional Suit Blazer%", baseValue: "Charcoal", premiumValue: "Navy", mainPrefix: "womens_blazer_main", premiumPrefix: "womens_blazer_navy" }
];

async function run() {
  const sb = getSupabase();
  const files = fs.readdirSync(artifactDir);

  const getLatestCopiedPath = (prefix) => {
    if (!prefix) return null;
    const matched = files.filter(f => f.startsWith(prefix) && f.endsWith('.png'));
    if (matched.length === 0) return null;
    matched.sort((a, b) => {
      const tA = parseInt(a.match(/_(\d+)\.png$/)?.[1] || "0");
      const tB = parseInt(b.match(/_(\d+)\.png$/)?.[1] || "0");
      return tB - tA;
    });
    const fileToCopy = matched[0];
    const src = path.join(artifactDir, fileToCopy);
    const destName = `${prefix}.png`;
    const dest = path.join(targetDir, destName);
    fs.copyFileSync(src, dest);
    return `/images/products/${destName}`;
  };

  for (const u of updates) {
    const mainImgPath = getLatestCopiedPath(u.mainPrefix);
    const premiumImgPath = getLatestCopiedPath(u.premiumPrefix);

    const { data: product } = await sb.from('Product').select('*').ilike('title', u.match).maybeSingle();
    if (product) {
      let currentImages = product.images || [];
      if (mainImgPath && !currentImages.includes(mainImgPath)) currentImages.unshift(mainImgPath);
      if (premiumImgPath && !currentImages.includes(premiumImgPath)) currentImages.push(premiumImgPath);

      const newVariants = (product.variants || []).map(v => {
        if (v.value === u.baseValue && mainImgPath) {
          return { ...v, image: mainImgPath };
        }
        if (v.value === u.premiumValue && premiumImgPath) {
          return { ...v, image: premiumImgPath };
        }
        return v;
      });
      
      const { error } = await sb.from('Product')
        .update({ images: currentImages, variants: newVariants })
        .eq('id', product.id);
        
      if (error) {
        console.error("Error updating", u.match, error.message);
      } else {
        console.log("Successfully wired variant images for:", product.title);
      }
    } else {
      console.log("Product not found for match:", u.match);
    }
  }
}

run().catch(console.error);
