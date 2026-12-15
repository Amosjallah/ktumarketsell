import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

async function main() {
  const sb = getSupabase();
  const { data: products } = await sb.from('Product').select('*');

  const updates = [
    {
      titleMatch: 'Samsung Galaxy A54',
      newTitle: 'Samsung Galaxy A54',
      images: [
        '/products/samsung_a54_graphite_1781942916459.png',
        '/products/samsung_a54_lime_1781942937941.png',
        '/products/samsung_a54_violet_1781942947587.png'
      ],
      variants: [
        { id: newId(), name: 'Color', value: 'Graphite', colorCode: '#4b4d4e', image: '/products/samsung_a54_graphite_1781942916459.png', price: null },
        { id: newId(), name: 'Color', value: 'Awesome Lime', colorCode: '#d5f070', image: '/products/samsung_a54_lime_1781942937941.png', price: null },
        { id: newId(), name: 'Color', value: 'Awesome Violet', colorCode: '#988bc4', image: '/products/samsung_a54_violet_1781942947587.png', price: null },
        { id: newId(), name: 'Storage', value: '128GB', price: null },
        { id: newId(), name: 'Storage', value: '256GB', price: 50 },
      ]
    },
    {
      titleMatch: 'Sneakers - Black/Gold',
      newTitle: 'Sporty Sneakers',
      images: [
        '/products/sneakers_black_gold_1781942957986.png',
        '/products/sneakers_white_red_1781942966692.png'
      ],
      variants: [
        { id: newId(), name: 'Color', value: 'Black/Gold', colorCode: '#000000', image: '/products/sneakers_black_gold_1781942957986.png', price: null },
        { id: newId(), name: 'Color', value: 'White/Red', colorCode: '#ffffff', image: '/products/sneakers_white_red_1781942966692.png', price: null },
        { id: newId(), name: 'Size', value: '41', price: null },
        { id: newId(), name: 'Size', value: '42', price: null },
        { id: newId(), name: 'Size', value: '43', price: null },
      ]
    },
    {
      titleMatch: 'Bamboo Storage Rack',
      newTitle: 'Bamboo Storage Rack',
      images: [
        '/products/bamboo_rack_natural_1781942977509.png'
      ],
      variants: [
        { id: newId(), name: 'Material', value: 'Natural Bamboo', colorCode: '#dcb881', price: null },
        { id: newId(), name: 'Size', value: '3-Tier', price: null },
        { id: newId(), name: 'Size', value: '4-Tier', price: 20 },
      ]
    },
    // The user also mentioned something about a headphone image having "Samsung Galaxy A54", we will rename whatever had "electronics_2.png" if not samsung.
    // Wait, the user said "Samsung Galaxy A54" was showing a headphone image. We just gave "Samsung Galaxy A54" actual phone images.
    // For others, we'll assign basic variants based on name.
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
    } else {
      // Fix variants for other products
      if (p.title.toLowerCase().includes('shirt') || p.title.toLowerCase().includes('skirt') || p.title.toLowerCase().includes('smock')) {
        await sb.from('Product').update({
          variants: [
            { id: newId(), name: 'Size', value: 'S', price: null },
            { id: newId(), name: 'Size', value: 'M', price: null },
            { id: newId(), name: 'Size', value: 'L', price: null },
            { id: newId(), name: 'Color', value: 'Standard', colorCode: '#888888', price: null }
          ]
        }).eq('id', p.id);
        count++;
      } else if (p.title.toLowerCase().includes('console') || p.title.toLowerCase().includes('conditioner')) {
         await sb.from('Product').update({
          variants: [
            { id: newId(), name: 'Type', value: 'Standard', price: null },
            { id: newId(), name: 'Type', value: 'Pro', price: 100 }
          ]
        }).eq('id', p.id);
        count++;
      }
    }
  }

  console.log(`Updated ${count} products.`);
}

main().catch(console.error);
