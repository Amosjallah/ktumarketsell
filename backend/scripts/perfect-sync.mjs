import { createClient } from '@supabase/supabase-js';
import https from 'https';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('./.env') });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function fetchDummyProducts() {
  return new Promise((resolve, reject) => {
    https.get('https://dummyjson.com/products?limit=200', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data).products));
    }).on('error', reject);
  });
}

async function run() {
  try {
    const allDummy = await fetchDummyProducts();
    const premiumDummy = allDummy.filter(p => p.images && p.images.length >= 4).slice(0, 46);
    
    if (premiumDummy.length < 46) {
      console.warn(`Only found ${premiumDummy.length} premium dummy products.`);
    }

    const { data: supaProducts, error: pError } = await sb.from('Product').select('id, categoryId');
    if (pError) throw pError;

    const { data: categories, error: cError } = await sb.from('Category').select('id, name');
    if (cError) throw cError;
    
    if (supaProducts.length === 0) {
      console.log('No existing products to update.');
      return;
    }

    console.log(`Starting 1-to-1 perfect sync for ${supaProducts.length} products...`);
    
    let successCount = 0;
    
    for (let i = 0; i < supaProducts.length; i++) {
      const sp = supaProducts[i];
      // Use premium dummy product, fallback to the first one if we run out
      const dp = premiumDummy[i] || premiumDummy[0];
      
      // Match category loosely or pick random
      let categoryId = categories[0].id;
      const matchedCat = categories.find(c => dp.category.toLowerCase().includes(c.name.toLowerCase()));
      if (matchedCat) categoryId = matchedCat.id;
      else categoryId = categories[i % categories.length].id; // cycle through categories

      // Create strictly exactly 4 variants representing the 4 angles
      const variantViews = ["Front View", "Side View", "Back View", "Detail View"];
      const newVariants = [];
      for (let v = 0; v < 4; v++) {
        newVariants.push({
          id: `v_${sp.id.slice(0,6)}_${v}`,
          name: "View",
          value: variantViews[v],
          image: dp.images[v],
          price: 0
        });
      }

      // Generate a new slug that is guaranteed to be clean
      const newSlug = dp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);

      const { error: updateError } = await sb.from('Product')
        .update({
          title: dp.title,
          description: dp.description || "A premium, high-quality product carefully selected for our catalog.",
          price: dp.price,
          compareAtPrice: (dp.price * 1.2).toFixed(2),
          images: dp.images.slice(0, 4), // Use exactly the 4 images
          variants: newVariants,
          categoryId: categoryId,
          slug: newSlug,
          updatedAt: new Date().toISOString()
        })
        .eq('id', sp.id);

      if (updateError) {
        console.error(`Error updating ${sp.id}:`, updateError);
      } else {
        successCount++;
        console.log(`Synced: ${dp.title}`);
      }
    }
    
    console.log(`\nPerfect Sync Complete! Successfully synchronized ${successCount} products.`);
    
  } catch (err) {
    console.error('Fatal sync error:', err);
  }
}

run();
