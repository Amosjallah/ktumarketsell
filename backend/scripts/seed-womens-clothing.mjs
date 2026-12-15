import fs from 'fs';
import path from 'path';
import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';
import { slugify } from '../src/utils/slugify.js';

const artifactDir = "C:\\Users\\EVANSCO TECH\\.gemini\\antigravity-ide\\brain\\37e1daf8-d671-4d3e-948d-3e69e5df94e5";
const targetDir = "c:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\products";

const imagePrefixes = [
  "womens_tshirt_main", "womens_tshirt_navy",
  "womens_blouse_main", "womens_blouse_feature",
  "womens_tank_main", "womens_tank_olive",
  "womens_pajama_main", "womens_pajama_feature",
  "womens_leggings_main", "womens_leggings_feature",
  "womens_jeans_main", "womens_jeans_vintage",
  "womens_blazer_main", "womens_blazer_navy"
];

const newProducts = [
  {
    title: "Classic V-Neck Cotton T-Shirt, Premium Basics, Women's Casual Wear, Everyday Essential",
    desc: "A premium classic V-neck women's cotton t-shirt. Soft, breathable, and perfectly tailored for everyday wear.",
    price: 25.00,
    compare: 35.00,
    mainPrefix: "womens_tshirt_main",
    featurePrefix: "",
    variantName: "Color",
    baseValue: "White",
    premiumValue: "Navy Blue",
    premiumCost: 0,
    premiumPrefix: "womens_tshirt_navy"
  },
  {
    title: "Elegant Silk Button-Down Blouse, Champagne, Office Wear, Luxury Women's Fashion, Long Sleeve",
    desc: "An elegant silk button-down blouse featuring mother-of-pearl buttons. Perfect for the office or high-fashion evening wear.",
    price: 85.00,
    compare: 120.00,
    mainPrefix: "womens_blouse_main",
    featurePrefix: "womens_blouse_feature",
    variantName: "Size",
    baseValue: "Medium",
    premiumValue: "Large",
    premiumCost: 0,
    premiumPrefix: ""
  },
  {
    title: "Ribbed Knit Racerback Tank Top, Athletic Casual, Minimalist Fashion, Women's Top",
    desc: "A ribbed knit racerback tank top. Form-fitting and versatile for athletic activities or minimalist streetwear.",
    price: 18.00,
    compare: 25.00,
    mainPrefix: "womens_tank_main",
    featurePrefix: "",
    variantName: "Color",
    baseValue: "Black",
    premiumValue: "Olive Green",
    premiumCost: 0,
    premiumPrefix: "womens_tank_olive"
  },
  {
    title: "Luxury Satin Pajama Robe Set, Dusty Rose, Sleepwear, Bridal, Women's Loungewear",
    desc: "A luxurious satin pajama robe set featuring elegant lace detailing. Unmatched comfort and premium aesthetic.",
    price: 65.00,
    compare: 90.00,
    mainPrefix: "womens_pajama_main",
    featurePrefix: "womens_pajama_feature",
    variantName: "Style",
    baseValue: "Robe Only",
    premiumValue: "2-Piece Set",
    premiumCost: 25.00,
    premiumPrefix: ""
  },
  {
    title: "High-Waisted Seamless Workout Leggings, Deep Plum, Athletic Wear, Yoga Pants, Gym Apparell",
    desc: "High-waisted seamless workout leggings designed with breathable stretch fabric for ultimate performance.",
    price: 45.00,
    compare: 60.00,
    mainPrefix: "womens_leggings_main",
    featurePrefix: "womens_leggings_feature",
    variantName: "Length",
    baseValue: "7/8 Length",
    premiumValue: "Full Length",
    premiumCost: 5.00,
    premiumPrefix: ""
  },
  {
    title: "Classic Straight Leg Denim Jeans, Light Wash, High Rise, Vintage Fit, Women's Bottoms",
    desc: "Classic straight leg women's denim jeans in a timeless light wash. Durable, stylish, and perfect for any outfit.",
    price: 75.00,
    compare: 95.00,
    mainPrefix: "womens_jeans_main",
    featurePrefix: "",
    variantName: "Wash",
    baseValue: "Light Wash",
    premiumValue: "Vintage Blue",
    premiumCost: 0,
    premiumPrefix: "womens_jeans_vintage"
  },
  {
    title: "Tailored Professional Suit Blazer, Charcoal Grey, Business Formal, Women's Outerwear, Work Wear",
    desc: "A tailored professional suit blazer. Sleek and structured, adding a high-fashion edge to your business attire.",
    price: 130.00,
    compare: 180.00,
    mainPrefix: "womens_blazer_main",
    featurePrefix: "",
    variantName: "Color",
    baseValue: "Charcoal",
    premiumValue: "Navy",
    premiumCost: 0,
    premiumPrefix: "womens_blazer_navy"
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
  const catSlug = 'womens-clothing';
  const { data: existingCat } = await sb.from('Category').select('*').eq('slug', catSlug).maybeSingle();
  let categoryId;
  if (!existingCat) {
    categoryId = newId();
    const { error: catErr } = await sb.from('Category').insert({
      id: categoryId,
      name: "Women's Clothing",
      slug: catSlug,
      description: 'Fashion-forward apparel, casual wear, and luxury pieces for women.',
      image: ''
    });
    if (catErr) throw new Error("Cat Error: " + catErr.message);
    console.log("Created Women's Clothing category");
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
