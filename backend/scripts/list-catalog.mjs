import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('./.env') });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function run() {
  const { data: products, error } = await sb.from('Product').select('id, title, categoryId, Category(name)');
  if (error) {
    console.error('Error fetching products:', error);
    return;
  }
  console.log(`Found ${products.length} products in the live database.`);
  products.forEach(p => console.log(`- [${p.Category?.name}] ${p.title} (${p.id})`));
}
run();
