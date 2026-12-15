import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  const keywords = ['Olive Oil', 'Coffee Beans', 'Honeycomb', 'Pink Salt', 'Balsamic Vinegar'];
  for (const kw of keywords) {
    const { data: p } = await sb.from('Product').select('title, variants').ilike('title', `%${kw}%`).maybeSingle();
    if (p) {
      console.log(`\nProduct: ${p.title}`);
      p.variants?.forEach(v => console.log(` - Variant: ${v.name} = ${v.value} (image: ${v.image})`));
    }
  }
}
run().catch(console.error);
