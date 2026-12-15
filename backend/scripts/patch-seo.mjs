import { createClient } from '@supabase/supabase-js';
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

const keywordMap = {
  "Premium Cotton Athletic T-Shirt": "Premium Cotton Athletic T-Shirt, Breathable, Workout, Summer, Men's Activewear",
  "Classic Aviator Sunglasses UV400": "Classic Aviator Sunglasses UV400, Polarized, Vintage Style, Summer Accessories",
  "True Wireless Earbuds Pro": "True Wireless Earbuds Pro, Bluetooth 5.3, Noise Cancelling, Premium Audio",
  "Luxury Cosmetics Collection": "Luxury Cosmetics Collection, Premium Beauty, Skincare, Hydrating, Natural Glow"
};

async function run() {
  try {
    const { data: products, error: fetchErr } = await sb.from('Product').select('id, title');
    if (fetchErr) throw fetchErr;

    console.log(`Found ${products.length} products to patch for SEO...`);

    let updated = 0;
    for (const p of products) {
      // Find the base title by removing existing keywords if any exist (though they shouldn't yet)
      const baseTitle = Object.keys(keywordMap).find(k => p.title.startsWith(k));
      
      if (baseTitle) {
        const newTitle = keywordMap[baseTitle];
        if (p.title !== newTitle) {
          const { error: updateErr } = await sb.from('Product').update({ title: newTitle }).eq('id', p.id);
          if (updateErr) {
            console.error(`Failed to update ${p.title}:`, updateErr);
          } else {
            console.log(`Updated: ${newTitle}`);
            updated++;
          }
        }
      }
    }

    console.log(`Successfully patched SEO titles for ${updated} products.`);
  } catch (e) {
    console.error('Fatal error:', e);
  }
}

run();
