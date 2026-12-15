import fs from 'fs';
import path from 'path';
import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';
import { slugify } from '../src/utils/slugify.js';

const newProducts = [
  {
    title: "Men's Classic Fit Dress Shirt, Wrinkle-Free, Premium Cotton, Business Casual",
    desc: "A premium classic fit dress shirt for men. Crafted from wrinkle-free cotton for all-day comfort in the office.",
    price: 45.00,
    compare: 60.00,
    mainImg: "https://dummyimage.com/800x800/cbd5e1/0f172a.png&text=White+Dress+Shirt",
    variantName: "Color",
    baseValue: "White",
    premiumValue: "Light Blue",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/bfdbfe/0f172a.png&text=Blue+Dress+Shirt"
  },
  {
    title: "Premium Tailored Men's Suit, Slim Fit, Business Formal, Wedding Attire",
    desc: "An impeccably tailored slim-fit suit designed for business professionals and formal events.",
    price: 195.00,
    compare: 250.00,
    mainImg: "https://dummyimage.com/800x800/1e3a8a/ffffff.png&text=Navy+Suit",
    variantName: "Color",
    baseValue: "Navy Blue",
    premiumValue: "Charcoal Grey",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/374151/ffffff.png&text=Charcoal+Suit"
  },
  {
    title: "Essential Crewneck Cotton T-Shirt, Men's Basics, Breathable, Everyday Wear",
    desc: "The ultimate everyday crewneck t-shirt. Soft, durable, and designed with a perfect modern fit.",
    price: 20.00,
    compare: 28.00,
    mainImg: "https://dummyimage.com/800x800/000000/ffffff.png&text=Black+T-Shirt",
    variantName: "Color",
    baseValue: "Black",
    premiumValue: "Heather Grey",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/9ca3af/ffffff.png&text=Grey+T-Shirt"
  },
  {
    title: "Slim Fit Stretch Chino Pants, Men's Trousers, Smart Casual, Workwear",
    desc: "Versatile stretch chino pants that bridge the gap between smart workwear and weekend casual.",
    price: 55.00,
    compare: 75.00,
    mainImg: "https://dummyimage.com/800x800/d4d4d8/0f172a.png&text=Khaki+Chinos",
    variantName: "Color",
    baseValue: "Khaki",
    premiumValue: "Navy",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/1e3a8a/ffffff.png&text=Navy+Chinos"
  },
  {
    title: "Men's Activewear Performance Joggers, Gym Pants, Athletic Fit, Moisture-Wicking",
    desc: "Performance joggers engineered for your toughest workouts and most relaxing rest days.",
    price: 40.00,
    compare: 55.00,
    mainImg: "https://dummyimage.com/800x800/18181b/ffffff.png&text=Black+Joggers",
    variantName: "Color",
    baseValue: "Black",
    premiumValue: "Dark Grey",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/3f3f46/ffffff.png&text=Dark+Grey+Joggers"
  },
  {
    title: "Vintage Wash Denim Jacket, Men's Outerwear, Classic Trucker Style, Casual Layering",
    desc: "A timeless vintage wash denim jacket. Built tough and designed to look better with every wear.",
    price: 85.00,
    compare: 110.00,
    mainImg: "https://dummyimage.com/800x800/3b82f6/ffffff.png&text=Blue+Denim+Jacket",
    variantName: "Wash",
    baseValue: "Classic Blue",
    premiumValue: "Washed Black",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/27272a/ffffff.png&text=Black+Denim+Jacket"
  },
  {
    title: "Heavyweight Winter Parka, Extreme Cold Weather, Insulated Men's Coat, Faux Fur Hood",
    desc: "Defeat the freeze with our heavyweight insulated winter parka, featuring a detachable faux fur hood.",
    price: 150.00,
    compare: 210.00,
    mainImg: "https://dummyimage.com/800x800/4d7c0f/ffffff.png&text=Olive+Parka",
    variantName: "Color",
    baseValue: "Olive Green",
    premiumValue: "True Black",
    premiumCost: 0,
    premiumImg: "https://dummyimage.com/800x800/000000/ffffff.png&text=Black+Parka"
  }
];

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function run() {
  const sb = getSupabase();

  // Create Category
  const catSlug = 'mens-clothing';
  const { data: existingCat } = await sb.from('Category').select('*').eq('slug', catSlug).maybeSingle();
  let categoryId;
  if (!existingCat) {
    categoryId = newId();
    const { error: catErr } = await sb.from('Category').insert({
      id: categoryId,
      name: "Men's Clothing",
      slug: catSlug,
      description: 'Classic staples, professional attire, and modern menswear essentials.',
      image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80'
    });
    if (catErr) throw new Error("Cat Error: " + catErr.message);
    console.log("Created Men's Clothing category");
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
    const images = [p.mainImg, p.premiumImg];
    
    let variants = [];
    if (p.variantName) {
      variants.push({
        id: newId(),
        name: p.variantName,
        value: p.baseValue,
        price: 0,
        image: p.mainImg
      });
      variants.push({
        id: newId(),
        name: p.variantName,
        value: p.premiumValue,
        price: p.premiumCost,
        image: p.premiumImg
      });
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
