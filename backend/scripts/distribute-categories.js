import { getSupabase } from '../src/lib/supabase.js';
import '../src/load-env.js';

async function main() {
  const sb = getSupabase();

  // Fetch all categories and products
  const { data: categories } = await sb.from('Category').select('*');
  const { data: products } = await sb.from('Product').select('*');

  if (!categories || !products) {
    console.log("No data found.");
    return;
  }

  // Shuffle products to ensure random distribution if we just evenly distribute them
  // But let's try to do it evenly: 5 per category
  let unassignedProducts = [...products];
  let count = 0;

  for (const category of categories) {
    // Take 5 products from the list
    const productsForCategory = unassignedProducts.splice(0, 5);
    
    for (const p of productsForCategory) {
      await sb.from('Product').update({
        categoryId: category.id
      }).eq('id', p.id);
      count++;
    }
  }

  console.log(`Successfully redistributed ${count} products evenly across the categories (5 per category)!`);
}

main().catch(console.error);
