import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';

dotenv.config({ path: path.resolve('./.env') });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const u = (id) => `https://images.unsplash.com/photo-${id}?w=500&q=80`;

const CURATED_CATALOG = [
  {
    title: "Premium Cotton Athletic T-Shirt",
    description: "Experience ultimate comfort with our premium breathable cotton blend. Perfect for workouts or casual wear.",
    price: 45,
    compareAtPrice: 65,
    categoryQuery: "Fashion",
    variantsConfig: {
      type1: { name: "Size", values: ["S", "M", "L", "XL", "XXL"] },
      type2: { 
        name: "Color", 
        options: [
          { value: "Black", colorCode: "#000000", image: u("1521572163474-6864f9cf17ab") },
          { value: "White", colorCode: "#ffffff", image: u("1529374255404-311a2a4f1fd9") },
          { value: "Red", colorCode: "#ff0000", image: u("1503342217505-b0a15ec3261c") },
          { value: "Blue", colorCode: "#0000ff", image: u("1583743814966-8936f5b7be1a") },
          { value: "Grey", colorCode: "#808080", image: u("1503341504253-dff4815485f1") }
        ] 
      }
    }
  },
  {
    title: "Classic Aviator Sunglasses UV400",
    description: "Timeless aviator style with polarized lenses to eliminate glare. 100% UV400 protection.",
    price: 120,
    compareAtPrice: 150,
    categoryQuery: "Fashion",
    variantsConfig: {
      type1: { name: "Size", values: ["Standard (55mm)", "Large (58mm)"] },
      type2: { 
        name: "Frame Color", 
        options: [
          { value: "Gold / Green", colorCode: "#FFD700", image: "/images/variants/sunglasses_variant_1.png" },
          { value: "Silver / Blue", colorCode: "#C0C0C0", image: "/images/variants/sunglasses_variant_2.png" },
          { value: "Black / Grey", colorCode: "#000000", image: "/images/variants/sunglasses_variant_3.png" },
          { value: "Rose Gold / Pink", colorCode: "#B76E79", image: "/images/variants/sunglasses_variant_4.png" },
          { value: "Bronze / Amber", colorCode: "#CD7F32", image: "/images/variants/sunglasses_variant_5.png" }
        ] 
      }
    }
  },
  {
    title: "True Wireless Earbuds Pro",
    description: "Active noise cancellation, transparency mode, and adaptive EQ. Up to 24 hours of listening time.",
    price: 199,
    compareAtPrice: 249,
    categoryQuery: "Electronics",
    variantsConfig: {
      type1: { name: "Warranty", values: ["1-Year Standard", "2-Year Extended (+GH₵50)"] },
      type2: { 
        name: "Color", 
        options: [
          { value: "Matte Black", colorCode: "#1a1a1a", image: "/images/variants/tech_variant_1.png" },
          { value: "Glossy White", colorCode: "#f2f2f2", image: "/images/variants/tech_variant_2.png" },
          { value: "Navy Blue", colorCode: "#000080", image: "/images/variants/tech_variant_3.png" },
          { value: "Rose Gold", colorCode: "#B76E79", image: "/images/variants/tech_variant_4.png" },
          { value: "Bright Red", colorCode: "#ff0000", image: "/images/variants/tech_variant_5.png" }
        ] 
      }
    }
  },
  {
    title: "Luxury Cosmetics Collection",
    description: "Our finest curated collection of premium cosmetics. Formulated with organic ingredients for a flawless finish.",
    price: 85,
    compareAtPrice: 110,
    categoryQuery: "Beauty",
    variantsConfig: {
      type1: { name: "Size", values: ["Standard Size", "Travel Mini Size"] },
      type2: { 
        name: "Product Focus", 
        options: [
          { value: "Hydrating Serum", image: "/images/variants/beauty_variant_1.png" },
          { value: "Liquid Lipstick", image: "/images/variants/beauty_variant_2.png" },
          { value: "Vitamin C Drops", image: "/images/variants/beauty_variant_3.png" },
          { value: "Body Scrub", image: "/images/variants/beauty_variant_4.png" },
          { value: "Eyeshadow Palette", image: "/images/variants/beauty_variant_5.png" }
        ] 
      }
    }
  }
];

async function run() {
  try {
    console.log('Force-cleaning existing products...');
    const { data: existing, error: fetchErr } = await sb.from('Product').select('id');
    if (fetchErr) throw fetchErr;

    if (existing && existing.length > 0) {
      const ids = existing.map(p => p.id);
      const { error: delErr } = await sb.from('Product').delete().in('id', ids);
      if (delErr) throw delErr;
      console.log(`Deleted ${ids.length} existing products.`);
    }

    const { data: categories, error: catErr } = await sb.from('Category').select('id, name');
    if (catErr) throw catErr;

    const { data: vendors, error: vErr } = await sb.from('Vendor').select('id');
    if (vErr) throw vErr;
    let vendorId = vendors && vendors.length > 0 ? vendors[0].id : null;

    console.log(`Inserting ${CURATED_CATALOG.length} ultra-premium curated products...`);

    for (let i = 0; i < CURATED_CATALOG.length; i++) {
      const p = CURATED_CATALOG[i];
      
      let categoryId = categories[0].id;
      const matchedCat = categories.find(c => c.name.toLowerCase().includes(p.categoryQuery.toLowerCase()));
      if (matchedCat) categoryId = matchedCat.id;

      // Extract unique images from the color options to act as the main product gallery
      const productImages = p.variantsConfig.type2.options.map(opt => opt.image);

      const newSlug = p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);

      // Build massive flat variant array covering all combinations!
      const newVariants = [];
      let vIndex = 0;
      
      // Sizes
      p.variantsConfig.type1.values.forEach(sizeVal => {
        newVariants.push({
          id: `v_size_${i}_${vIndex++}`,
          name: p.variantsConfig.type1.name,
          value: sizeVal,
          price: 0
        });
      });

      // Colors/Styles
      p.variantsConfig.type2.options.forEach(opt => {
        newVariants.push({
          id: `v_col_${i}_${vIndex++}`,
          name: p.variantsConfig.type2.name,
          value: opt.value,
          image: opt.image,
          colorCode: opt.colorCode || null,
          price: 0
        });
      });

      const { error: insertErr } = await sb.from('Product').insert({
        id: crypto.randomUUID(),
        title: p.title,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        images: productImages, // 5 perfect images
        variants: newVariants,
        categoryId: categoryId,
        vendorId: vendorId,
        slug: newSlug,
        updatedAt: new Date().toISOString()
      });

      if (insertErr) {
        console.error(`Failed to insert ${p.title}:`, insertErr);
      } else {
        console.log(`Successfully curated: ${p.title}`);
      }
    }

    console.log('Curated Sync Complete! Database is now ultra-premium.');

  } catch (err) {
    console.error('Fatal sync error:', err);
  }
}

run();
