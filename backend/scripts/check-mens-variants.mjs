import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  const titles = ['%Heavyweight Winter Parka%', '%Vintage Wash Denim Jacket%'];
  for (const t of titles) {
    const { data: p } = await sb.from('Product').select('title, variants').ilike('title', t).maybeSingle();
    if (p) {
      console.log(`\nProduct: ${p.title}`);
      p.variants?.forEach(v => console.log(` - Variant: ${v.name} = ${v.value} (image: ${v.image})`));
    }
  }
}
run().catch(console.error);
