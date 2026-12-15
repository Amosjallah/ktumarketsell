import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

const localImages = {
  beauty: [
    "/categories/beauty.png",
    "/products/beauty_1.png",
    "/products/beauty_2.png"
  ],
  electronics: [
    "/categories/electronics.png",
    "/products/electronics_1.png",
    "/products/electronics_2.png"
  ],
  fashion: [
    "/categories/fashion.png",
    "/products/fashion_1.png",
    "/products/fashion_2.png"
  ],
  home: [
    "/categories/home.png",
    "/products/home_1.png",
    "/products/home_2.png"
  ],
  stationery: [
    "/categories/stationery.png",
    "/products/stationery_1.png",
    "/products/stationery_2.png"
  ]
};

async function run() {
  console.log("Starting product refinement script (V3 - Using Local E-Commerce Images only)...");
  const sb = getSupabase();

  const { data: products, error } = await sb.from('Product').select('id, Category(slug)');
  if (error) {
    console.error("Error fetching products:", error);
    process.exit(1);
  }

  let updatedCount = 0;
  let categoryCounters = { beauty: 0, electronics: 0, fashion: 0, home: 0, stationery: 0 };

  for (const p of products) {
    const slug = (p.Category?.slug || 'home').toLowerCase();
    const imgArr = localImages[slug] || localImages.home;
    const imgIndex = categoryCounters[slug] % imgArr.length;
    const newImage = imgArr[imgIndex];

    categoryCounters[slug]++;

    const { error: updateErr } = await sb.from('Product').update({
      images: [newImage]
    }).eq('id', p.id);

    if (updateErr) {
      console.error(`Failed to update ${p.id}:`, updateErr.message);
    } else {
      updatedCount++;
    }
  }

  console.log(`Successfully updated ${updatedCount} products with guaranteed local e-commerce images!`);
  process.exit(0);
}

run();
