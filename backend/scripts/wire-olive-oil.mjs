import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  const { data: product } = await sb.from('Product').select('*').ilike('title', '%Artisan Organic Extra Virgin Olive Oil%').maybeSingle();
  if (product) {
    const newVariants = (product.variants || []).map(v => {
      if (v.value === '1L') {
        return { ...v, image: '/images/products/grocery_olive_oil_1L.png' };
      }
      return v;
    });
    const { error } = await sb.from('Product').update({ variants: newVariants }).eq('id', product.id);
    if (!error) console.log('Successfully wired Olive Oil 1L variant!');
  }
}
run().catch(console.error);
