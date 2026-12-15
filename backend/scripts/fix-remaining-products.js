import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

const templates = [
  {
    title: 'Samsung Galaxy A54',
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
    title: 'Sporty Sneakers',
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
    title: 'Bamboo Storage Rack',
    images: ['/products/bamboo_rack_natural_1781942977509.png'],
    variants: [
      { id: newId(), name: 'Material', value: 'Natural Bamboo', colorCode: '#dcb881', price: null },
      { id: newId(), name: 'Size', value: '3-Tier', price: null },
      { id: newId(), name: 'Size', value: '4-Tier', price: 20 },
    ]
  },
  {
    title: 'Modern Split Air Conditioner',
    images: ['/products/nasco_ac_1781943646766.png'],
    variants: [
      { id: newId(), name: 'Capacity', value: '1.5HP', price: null },
      { id: newId(), name: 'Capacity', value: '2.0HP', price: 150 },
    ]
  },
  {
    title: 'Traditional Beaded Necklace Set',
    images: ['/products/beaded_necklace_1781943657144.png'],
    variants: [
      { id: newId(), name: 'Color', value: 'Multicolor', colorCode: '#e84e1b', price: null },
      { id: newId(), name: 'Color', value: 'Gold/White', colorCode: '#d4af37', price: 20 },
    ]
  },
  {
    title: 'Scientific Calculator fx-991EX',
    images: ['/products/calculator_fx991ex_1781943668022.png'],
    variants: [
      { id: newId(), name: 'Color', value: 'Black', colorCode: '#000000', price: null },
      { id: newId(), name: 'Color', value: 'Pink', colorCode: '#ffc0cb', price: 5 },
    ]
  },
  {
    title: 'Ankara Pattern Wrap Skirt',
    images: ['/products/ankara_skirt_1781943677983.png'],
    variants: [
      { id: newId(), name: 'Size', value: 'S', price: null },
      { id: newId(), name: 'Size', value: 'M', price: null },
      { id: newId(), name: 'Size', value: 'L', price: null },
      { id: newId(), name: 'Size', value: 'XL', price: 10 },
    ]
  },
  {
    title: 'Handcrafted Clay Vase',
    images: ['/products/clay_vase_1781943685864.png'],
    variants: [
      { id: newId(), name: 'Size', value: 'Medium', price: null },
      { id: newId(), name: 'Size', value: 'Large', price: 40 },
      { id: newId(), name: 'Finish', value: 'Matte', price: null },
      { id: newId(), name: 'Finish', value: 'Glossy', price: 15 },
    ]
  },
  {
    title: 'Next-Gen Gaming Console PS5',
    images: ['/products/ps5_console_1781943694670.png'],
    variants: [
      { id: newId(), name: 'Edition', value: 'Digital Edition', price: null },
      { id: newId(), name: 'Edition', value: 'Disc Edition', price: 100 },
    ]
  },
  {
    title: 'Turmeric Brightening Body Scrub',
    images: ['/products/turmeric_scrub_1781943703125.png'],
    variants: [
      { id: newId(), name: 'Size', value: '250ml', price: null },
      { id: newId(), name: 'Size', value: '500ml', price: 25 },
    ]
  },
  {
    title: 'Premium Wooden Center Table',
    images: ['/products/center_table_1781943713080.png'],
    variants: [
      { id: newId(), name: 'Wood Type', value: 'Oak', colorCode: '#8b5a2b', price: null },
      { id: newId(), name: 'Wood Type', value: 'Walnut', colorCode: '#5c4033', price: 50 },
    ]
  },
  {
    title: 'Traditional Ghanaian Smock',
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

async function main() {
  const sb = getSupabase();
  const { data: products } = await sb.from('Product').select('*');

  const validTitles = templates.map(t => t.title);
  let count = 0;

  for (const p of products || []) {
    if (!validTitles.includes(p.title)) {
      // Pick a random template based on the product ID or count
      const template = templates[count % templates.length];
      console.log(`Replacing mismatched product "${p.title}" -> "${template.title}"`);
      
      await sb.from('Product').update({
        title: template.title,
        images: template.images,
        variants: template.variants
      }).eq('id', p.id);
      count++;
    }
  }

  console.log(`Cleaned up ${count} mismatched products.`);
}

main().catch(console.error);
