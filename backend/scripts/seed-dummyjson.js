import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

async function main() {
  const sb = getSupabase();

  console.log('Fetching products from DummyJSON...');
  const res = await fetch('https://dummyjson.com/products?limit=50');
  const data = await res.json();
  const dummyProducts = data.products;

  console.log(`Fetched ${dummyProducts.length} products.`);

  // Clear existing products and categories
  console.log('Clearing existing database entries...');
  await sb.from('Product').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await sb.from('Category').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  // Extract unique categories
  const categoryNames = [...new Set(dummyProducts.map(p => p.category))];
  const categoryMap = {};

  console.log('Inserting new categories...');
  for (const cat of categoryNames) {
    const slug = cat.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const catData = {
      id: newId(),
      name: cat.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      slug: slug,
      image: dummyProducts.find(p => p.category === cat).thumbnail,
      description: `Shop the best ${cat.replace('-', ' ')} products.`
    };
    await sb.from('Category').insert(catData);
    categoryMap[cat] = catData.id;
  }

  console.log('Inserting completely unique products...');
  for (const dp of dummyProducts) {
    const variants = [
      { id: newId(), name: 'Standard', value: 'Default', price: null }
    ];

    const prodData = {
      id: newId(),
      categoryId: categoryMap[dp.category],
      title: dp.title,
      slug: dp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: dp.description,
      price: dp.price,
      compareAtPrice: Math.round(dp.price / (1 - dp.discountPercentage / 100)),
      images: dp.images, // Array of images
      stock: dp.stock,
      vendorId: '1c0c29f6-0610-48e0-a757-bbdc330dbf97', // Using Amos vendor ID
      variants: variants
    };

    await sb.from('Product').insert(prodData);
  }

  console.log('Database successfully seeded with 50 completely unique products from diverse categories!');
}

main().catch(console.error);
