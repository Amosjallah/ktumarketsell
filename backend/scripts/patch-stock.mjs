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

async function run() {
  try {
    const { data: products, error: fetchErr } = await sb.from('Product').select('id, title, stock');
    if (fetchErr) throw fetchErr;

    console.log(`Found ${products.length} products to patch...`);

    let updated = 0;
    for (const p of products) {
      const { error: updateErr } = await sb.from('Product').update({ stock: 100 }).eq('id', p.id);
      if (updateErr) {
        console.error(`Failed to update ${p.title}:`, updateErr);
      } else {
        updated++;
      }
    }

    console.log(`Successfully patched stock to 100 for ${updated} products.`);
  } catch (e) {
    console.error('Fatal error:', e);
  }
}

run();
