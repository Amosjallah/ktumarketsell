import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';

// Load env
import '../src/load-env.js';

async function main() {
  const sb = getSupabase();

  // 1. Fetch all categories to map their slugs to the local images
  const { data: categories } = await sb.from('Category').select('id, slug, name');
  const catMap = {};
  for (const c of categories || []) {
    catMap[c.id] = c;
  }

  // 2. Fetch all products
  const { data: products } = await sb.from('Product').select('*');
  console.log(`Found ${products.length} products to process.`);

  let updatedCount = 0;

  for (const p of products || []) {
    let changed = false;
    let updates = {};

    // Check images
    if (!p.images || p.images.length === 0 || p.images[0].includes('unsplash')) {
      const cat = catMap[p.categoryId];
      if (cat) {
        // use local category images as fallback if unsplash is dead
        let localImg = '/categories/default.png'; // fallback
        const s = cat.slug.toLowerCase();
        if (s.includes('beauty')) localImg = '/categories/beauty.png';
        else if (s.includes('electronic') || s.includes('tech')) localImg = '/categories/electronics.png';
        else if (s.includes('fashion') || s.includes('cloth')) localImg = '/categories/fashion.png';
        else if (s.includes('home')) localImg = '/categories/home.png';
        else if (s.includes('stationery')) localImg = '/categories/stationery.png';

        updates.images = [localImg];
        changed = true;
      }
    }

    // Check variants
    if (!p.variants || p.variants.length === 0) {
      // Generate some basic variants
      const variants = [
        { id: newId(), name: 'Size', value: 'Small', price: null },
        { id: newId(), name: 'Size', value: 'Medium', price: 10 },
        { id: newId(), name: 'Size', value: 'Large', price: 20 },
      ];
      updates.variants = variants;
      changed = true;
    }

    if (changed) {
      const { error } = await sb.from('Product').update(updates).eq('id', p.id);
      if (error) {
        console.error(`Failed to update product ${p.id}:`, error);
      } else {
        updatedCount++;
      }
    }
  }

  console.log(`Successfully updated ${updatedCount} products with variants/images.`);
}

main().catch(console.error);
