import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  const { data: products } = await sb.from('Product').select('title, variants');
  let unwired = 0;
  for (const p of products) {
    if (!p.variants) continue;
    for (const v of p.variants) {
      if (!v.image || v.image === "") {
        console.log(`Unwired: ${p.title} -> ${v.name}: ${v.value}`);
        unwired++;
      }
    }
  }
  console.log(`Total unwired variants: ${unwired}`);
}
run().catch(console.error);
