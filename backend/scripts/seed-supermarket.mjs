import fs from 'fs';
import path from 'path';
import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';
import { slugify } from '../src/utils/slugify.js';

const artifactDir = "C:\\Users\\EVANSCO TECH\\.gemini\\antigravity-ide\\brain\\37e1daf8-d671-4d3e-948d-3e69e5df94e5";
const targetDir = "c:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\products";

const imagePrefixes = [
  "grocery_olive_oil_main", "grocery_coffee_main", "grocery_honey_main", "grocery_salt_main", "grocery_vinegar_main",
  "grocery_olive_oil_1L", "grocery_coffee_dark_roast", "grocery_honey_clover", "grocery_salt_coarse", "grocery_vinegar_25yr",
  "grocery_olive_oil_feature", "grocery_coffee_feature", "grocery_honey_feature", "grocery_salt_feature", "grocery_vinegar_feature"
];

const newProducts = [
  {
    title: "Artisan Organic Extra Virgin Olive Oil",
    desc: "Premium organic extra virgin olive oil cold-pressed from the finest Tuscan olives. Featuring a rich, smooth flavor profile perfect for finishing dishes.",
    price: 35.00,
    compare: 45.00,
    mainPrefix: "grocery_olive_oil_main",
    featurePrefix: "grocery_olive_oil_feature",
    variantName: "Size",
    baseValue: "500ml",
    premiumValue: "1L",
    premiumCost: 15.00,
    premiumPrefix: "grocery_olive_oil_1L"
  },
  {
    title: "Premium Roasted Espresso Coffee Beans",
    desc: "Single-origin espresso beans carefully dark roasted to perfection. Notes of dark chocolate, caramel, and a hint of smoke.",
    price: 24.00,
    compare: 30.00,
    mainPrefix: "grocery_coffee_main",
    featurePrefix: "grocery_coffee_feature",
    variantName: "Roast",
    baseValue: "Medium Roast",
    premiumValue: "Dark Roast",
    premiumCost: 0,
    premiumPrefix: "grocery_coffee_dark_roast"
  },
  {
    title: "Pure Organic Raw Honeycomb",
    desc: "100% natural, raw honeycomb harvested from organic wildflower fields. Unfiltered and rich in antioxidants, complete with a glass jar and dipper.",
    price: 28.00,
    compare: 35.00,
    mainPrefix: "grocery_honey_main",
    featurePrefix: "grocery_honey_feature",
    variantName: "Type",
    baseValue: "Wildflower",
    premiumValue: "Clover",
    premiumCost: 0,
    premiumPrefix: "grocery_honey_clover"
  },
  {
    title: "Himalayan Pink Salt Artisan Grinder",
    desc: "Authentic Himalayan pink salt crystals housed in a sleek, adjustable stainless steel grinder. Adds premium flavor and aesthetic to any culinary creation.",
    price: 22.00,
    compare: 28.00,
    mainPrefix: "grocery_salt_main",
    featurePrefix: "grocery_salt_feature",
    variantName: "Grind",
    baseValue: "Fine",
    premiumValue: "Coarse",
    premiumCost: 0,
    premiumPrefix: "grocery_salt_coarse"
  },
  {
    title: "Aged Italian Balsamic Vinegar",
    desc: "Authentic thick, sweet, and complex balsamic vinegar directly from Modena. The perfect luxury addition to your charcuterie boards or caprese salads.",
    price: 45.00,
    compare: 60.00,
    mainPrefix: "grocery_vinegar_main",
    featurePrefix: "grocery_vinegar_feature",
    variantName: "Age",
    baseValue: "10-Year Reserve",
    premiumValue: "25-Year Reserve",
    premiumCost: 25.00,
    premiumPrefix: "grocery_vinegar_25yr"
  }
];

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function run() {
  const sb = getSupabase();
  const files = fs.readdirSync(artifactDir);
  const movedPaths = {};

  // Copy files
  for (const prefix of imagePrefixes) {
    const matched = files.filter(f => f.startsWith(prefix) && f.endsWith('.png'));
    if (matched.length > 0) {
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
      console.log(`Copied ${fileToCopy} -> ${destName}`);
      movedPaths[prefix] = `/images/products/${destName}`;
    } else {
      console.log(`Warning: No match for prefix ${prefix}`);
    }
  }

  // Create Category
  const catSlug = 'supermarket';
  const { data: existingCat } = await sb.from('Category').select('*').eq('slug', catSlug).maybeSingle();
  let categoryId;
  if (!existingCat) {
    categoryId = newId();
    const { error: catErr } = await sb.from('Category').insert({
      id: categoryId,
      name: 'Supermarket',
      slug: catSlug,
      description: 'Premium artisan groceries and culinary essentials.',
      image: ''
    });
    if (catErr) throw new Error("Cat Error: " + catErr.message);
    console.log('Created Supermarket category');
  } else {
    categoryId = existingCat.id;
  }

  // Get a vendor
  const { data: vendors } = await sb.from('Vendor').select('*').eq('approvalStatus', 'approved').limit(1);
  if (!vendors || vendors.length === 0) throw new Error('No approved vendor found to assign products to.');
  const vendorId = vendors[0].id;

  // Insert Products
  for (const p of newProducts) {
    const pId = newId();
    const images = [];
    if (movedPaths[p.mainPrefix]) images.push(movedPaths[p.mainPrefix]);
    if (movedPaths[p.featurePrefix]) images.push(movedPaths[p.featurePrefix]);
    
    let variants = [];
    if (p.variantName) {
      variants.push({
        id: newId(),
        name: p.variantName,
        value: p.baseValue,
        price: 0,
        image: movedPaths[p.mainPrefix] || ""
      });
      variants.push({
        id: newId(),
        name: p.variantName,
        value: p.premiumValue,
        price: p.premiumCost,
        image: movedPaths[p.premiumPrefix] || ""
      });
      if (movedPaths[p.premiumPrefix] && !images.includes(movedPaths[p.premiumPrefix])) {
        images.push(movedPaths[p.premiumPrefix]);
      }
    }

    const { error: prodErr } = await sb.from('Product').insert({
      id: pId,
      title: p.title,
      slug: slugify(p.title) + '-' + Math.random().toString(36).slice(2, 6),
      description: p.desc,
      price: p.price,
      compareAtPrice: p.compare,
      images,
      categoryId,
      vendorId,
      stock: 100,
      active: true,
      variants,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    if (prodErr) throw new Error("Product Error: " + prodErr.message);
    console.log(`Created product: ${p.title}`);
  }
  
  console.log("DB Update Complete!");
}

run().catch(console.error);
