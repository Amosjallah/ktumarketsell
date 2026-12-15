import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

const names = {
  beauty: [
    "Raw Organic Shea Butter 500g", "African Black Soap (Alata Samina)", 
    "Cocoa Butter Body Lotion", "Baobab Oil - Cold Pressed", 
    "Neem Tree Face Wash", "Coconut Oil Hair Serum", "Aloe Vera Gel",
    "Turmeric Brightening Scrub", "Moringa Body Butter", "Hibiscus Hair Spray"
  ],
  electronics: [
    "Infinix Note 30 Pro 256GB", "Tecno Spark 10 128GB", "Oraimo FreePods 4", 
    "Hisense 43 inch Smart TV", "Hp 15 Laptop - Core i5", "MacBook Air M1 256GB", 
    "Syinix Blender 1.5L", "Nasco 1.5HP Air Conditioner", "Samsung Galaxy A54", 
    "Sony PlayStation 5 Console"
  ],
  fashion: [
    "Kente Print Maxi Dress", "African Print Men's Shirt", "Ankara Pattern Wrap Skirt", 
    "Woven Straw Handbag", "Beaded Necklace Set", "Ghanaian Smock (Batakari)", 
    "Sneakers - Black/Gold", "Dashiki T-Shirt", "Leather Slippers (Ahenema)",
    "Fugu Traditional Wear"
  ],
  home: [
    "Handcrafted Wooden Center Table", "Shea Butter Scented Candle", "Woven Bolga Basket", 
    "Ceramic Dining Set 16pcs", "Velvet Throw Pillows (Set of 2)", "Standing Fan (Binatone)", 
    "Abstract Wall Canvas", "Kente Pattern Bed Sheet King", "Bamboo Storage Rack", 
    "Decorative Clay Vase"
  ],
  stationery: [
    "KNUST Branded Notebook", "Premium Leather Journal", "Parker Pen Gift Set", 
    "Scientific Calculator fx-991EX", "Desk Organizer Set", "Sketchpad A4 100 Pages", 
    "Sticky Notes Assorted Colors", "Highlighter Pack", "Mathematical Set", "A4 Copy Paper Box"
  ]
};

const priceRanges = {
  beauty: { min: 30, max: 250 },
  electronics: { min: 250, max: 8000 },
  fashion: { min: 80, max: 450 },
  home: { min: 100, max: 1500 },
  stationery: { min: 20, max: 350 }
};

// Reliable Unsplash IDs
const images = {
  beauty: [
    "1556228578-0d85b1a4d571", "1608248543803-ba4f8c70ae0b", "1596462502278-27bf85033c46",
    "1571781526291-c422896504a4", "1615397323281-a8d6be6fec91", "1598440947619-2c35fc9aa908"
  ],
  electronics: [
    "1498049794561-7780e7231661", "1505740420928-5e560c06d30e", "1546868871-7041f2a55e12",
    "1517336714731-489689fd1ca8", "1606220838312-7daef5eb55b1", "1508210332822-6b9f2d1e2e12"
  ],
  fashion: [
    "1515886657613-9f3515b0c78f", "1539082217094-805331f0e4b8", "1483985988355-763728e1935b",
    "1550614000-4b95d4ba53af", "1485230895920-ee92eb82e854", "1503342217505-b0a15ec3261c"
  ],
  home: [
    "1555041469-a586c61ea9bc", "1484101403630-1c0c20141680", "1513694203232-719f280a24ab",
    "1505691909985-e1ddfc36e299", "1524758631624-e2822e304c36", "1505692258814-c4a0bbafca16"
  ],
  stationery: [
    "1544816155105-5370ce8cae37", "1517842645767-063428d085ed", "1456735190827-d2024de36868",
    "1497032205567-50ee9796677f", "1501696428447-19a9dbd44f6c", "1507983693247-4952bd01cb18"
  ]
};

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function run() {
  console.log("Starting product refinement script...");
  const sb = getSupabase();

  const { data: products, error } = await sb.from('Product').select('*, Category(slug)');
  if (error) {
    console.error("Error fetching products:", error);
    process.exit(1);
  }

  console.log(`Found ${products.length} products to update.`);

  let updatedCount = 0;
  let categoryCounters = { beauty: 0, electronics: 0, fashion: 0, home: 0, stationery: 0 };

  for (const p of products) {
    const slug = (p.Category?.slug || 'home').toLowerCase();
    
    // Pick name
    const nameArr = names[slug] || names.home;
    const nameIndex = categoryCounters[slug] % nameArr.length;
    const newName = nameArr[nameIndex];

    // Pick price
    const range = priceRanges[slug] || priceRanges.home;
    const newPrice = getRandomInt(range.min, range.max);

    // Pick image
    const imgArr = images[slug] || images.home;
    const imgIndex = categoryCounters[slug] % imgArr.length;
    // We alternate between the Unsplash ID and a picsum unique image to ensure full uniqueness
    let newImage = "";
    if (categoryCounters[slug] % 2 === 0) {
      newImage = `https://images.unsplash.com/photo-${imgArr[imgIndex]}?auto=format&fit=crop&w=800&q=80`;
    } else {
      newImage = `https://picsum.photos/seed/${p.id}/800/800`;
    }

    categoryCounters[slug]++;

    // Update variants to have sensible pricing
    const newVariants = Array.isArray(p.variants) ? p.variants.map((v, i) => ({
      ...v,
      price: i === 0 ? null : getRandomInt(10, Math.max(15, Math.floor(newPrice * 0.2)))
    })) : p.variants;

    const { error: updateErr } = await sb.from('Product').update({
      title: newName,
      slug: newName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + p.id.split('-')[0],
      price: newPrice,
      images: [newImage],
      variants: newVariants
    }).eq('id', p.id);

    if (updateErr) {
      console.error(`Failed to update ${p.id}:`, updateErr.message);
    } else {
      updatedCount++;
    }
  }

  console.log(`Successfully updated ${updatedCount} products with realistic names, prices, and unique images!`);
  process.exit(0);
}

run();
