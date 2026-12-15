import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

async function main() {
  const sb = getSupabase();
  const { data: products } = await sb.from('Product').select('*');

  const updates = [
    {
      titleMatch: 'Nasco 1.5HP Air Conditioner',
      newTitle: 'Modern Split Air Conditioner',
      images: ['/products/nasco_ac_1781943646766.png'],
      variants: [
        { id: newId(), name: 'Capacity', value: '1.5HP', price: null },
        { id: newId(), name: 'Capacity', value: '2.0HP', price: 150 },
      ]
    },
    {
      titleMatch: 'Beaded Necklace Set',
      newTitle: 'Traditional Beaded Necklace Set',
      images: ['/products/beaded_necklace_1781943657144.png'],
      variants: [
        { id: newId(), name: 'Color', value: 'Multicolor', colorCode: '#e84e1b', price: null },
        { id: newId(), name: 'Color', value: 'Gold/White', colorCode: '#d4af37', price: 20 },
      ]
    },
    {
      titleMatch: 'Scientific Calculator fx-991EX',
      newTitle: 'Scientific Calculator fx-991EX',
      images: ['/products/calculator_fx991ex_1781943668022.png'],
      variants: [
        { id: newId(), name: 'Color', value: 'Black', colorCode: '#000000', price: null },
        { id: newId(), name: 'Color', value: 'Pink', colorCode: '#ffc0cb', price: 5 },
      ]
    },
    {
      titleMatch: 'Ankara Pattern Wrap Skirt',
      newTitle: 'Ankara Pattern Wrap Skirt',
      images: ['/products/ankara_skirt_1781943677983.png'],
      variants: [
        { id: newId(), name: 'Size', value: 'S', price: null },
        { id: newId(), name: 'Size', value: 'M', price: null },
        { id: newId(), name: 'Size', value: 'L', price: null },
        { id: newId(), name: 'Size', value: 'XL', price: 10 },
      ]
    },
    {
      titleMatch: 'Decorative Clay Vase',
      newTitle: 'Handcrafted Clay Vase',
      images: ['/products/clay_vase_1781943685864.png'],
      variants: [
        { id: newId(), name: 'Size', value: 'Medium', price: null },
        { id: newId(), name: 'Size', value: 'Large', price: 40 },
        { id: newId(), name: 'Finish', value: 'Matte', price: null },
        { id: newId(), name: 'Finish', value: 'Glossy', price: 15 },
      ]
    },
    {
      titleMatch: 'Sony PlayStation 5 Console',
      newTitle: 'Next-Gen Gaming Console PS5',
      images: ['/products/ps5_console_1781943694670.png'],
      variants: [
        { id: newId(), name: 'Edition', value: 'Digital Edition', price: null },
        { id: newId(), name: 'Edition', value: 'Disc Edition', price: 100 },
        { id: newId(), name: 'Bundle', value: 'Console Only', price: null },
        { id: newId(), name: 'Bundle', value: '+ Extra Controller', price: 70 },
      ]
    },
    {
      titleMatch: 'Turmeric Brightening Scrub',
      newTitle: 'Turmeric Brightening Body Scrub',
      images: ['/products/turmeric_scrub_1781943703125.png'],
      variants: [
        { id: newId(), name: 'Size', value: '250ml', price: null },
        { id: newId(), name: 'Size', value: '500ml', price: 25 },
      ]
    },
    {
      titleMatch: 'Handcrafted Wooden Center Table',
      newTitle: 'Premium Wooden Center Table',
      images: ['/products/center_table_1781943713080.png'],
      variants: [
        { id: newId(), name: 'Wood Type', value: 'Oak', colorCode: '#8b5a2b', price: null },
        { id: newId(), name: 'Wood Type', value: 'Walnut', colorCode: '#5c4033', price: 50 },
      ]
    },
    {
      titleMatch: 'Ghanaian Smock (Batakari)',
      newTitle: 'Traditional Ghanaian Smock',
      images: ['/products/batakari_1781943721627.png'],
      variants: [
        { id: newId(), name: 'Color', value: 'Blue/White', colorCode: '#1e3f66', price: null },
        { id: newId(), name: 'Color', value: 'Red/Black', colorCode: '#8b0000', price: 15 },
        { id: newId(), name: 'Size', value: 'M', price: null },
        { id: newId(), name: 'Size', value: 'L', price: null },
        { id: newId(), name: 'Size', value: 'XL', price: 10 },
      ]
    }
  ];

  let count = 0;

  for (const p of products || []) {
    let match = updates.find(u => p.title.includes(u.titleMatch));
    
    if (match) {
      console.log(`Updating ${p.title} -> ${match.newTitle}`);
      await sb.from('Product').update({
        title: match.newTitle,
        images: match.images,
        variants: match.variants
      }).eq('id', p.id);
      count++;
    }
  }

  console.log(`Updated ${count} products.`);
}

main().catch(console.error);
