import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  const { data: products } = await sb.from('Product').select('title, id');
  console.log("All Product Titles in DB:");
  products.forEach(p => console.log(p.title));
}
run().catch(console.error);
