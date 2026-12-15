import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

const aliCategories = [
  { name: "Phones & Telecommunications", image: "/categories/electronics.png" },
  { name: "Computer, Office & Security", image: "/categories/electronics.png" },
  { name: "Consumer Electronics", image: "/categories/electronics.png" },
  { name: "Jewelry & Watches", image: "/categories/fashion.png" },
  { name: "Home, Pet & Appliances", image: "/categories/home.png" },
  { name: "Bags & Shoes", image: "/categories/fashion.png" },
  { name: "Beauty, Health & Hair", image: "/categories/beauty.png" },
  { name: "Automobiles & Motorcycles", image: "/categories/electronics.png" },
  { name: "Women's Fashion", image: "/categories/fashion.png" },
  { name: "Men's Fashion", image: "/categories/fashion.png" }
];

const categoryMapping = {
  'Smartphones': 'Phones & Telecommunications',
  'Laptops': 'Computer, Office & Security',
  'Fragrances': 'Beauty, Health & Hair',
  'Skincare': 'Beauty, Health & Hair',
  'Groceries': 'Home, Pet & Appliances',
  'Home Decoration': 'Home, Pet & Appliances',
  'Furniture': 'Home, Pet & Appliances',
  'Tops': 'Women\'s Fashion',
  'Womens Dresses': 'Women\'s Fashion',
  'Mens Shirts': 'Men\'s Fashion',
  'Mens Shoes': 'Men\'s Fashion',
  'Mens Watches': 'Jewelry & Watches',
  'Womens Watches': 'Jewelry & Watches',
  'Womens Bags': 'Bags & Shoes',
  'Womens Jewellery': 'Jewelry & Watches',
  'Sunglasses': 'Women\'s Fashion',
  'Automotive': 'Automobiles & Motorcycles',
  'Motorcycle': 'Automobiles & Motorcycles',
  'Lighting': 'Home, Pet & Appliances',
  'Sports Accessories': 'Consumer Electronics',
  'Tablets': 'Computer, Office & Security',
  'Mobile Accessories': 'Phones & Telecommunications',
  'Kitchen Accessories': 'Home, Pet & Appliances',
  'Skin Care': 'Beauty, Health & Hair',
  'Womens Shoes': 'Bags & Shoes'
};

const seoPrefixes = ["Original", "High Quality", "2024 New", "Luxury", "Premium", "Hot Sale", "Global Version"];
const seoSuffixes = ["Fast Shipping", "Wholesale Dropshipping", "Best Gift", "Top Rated", "Free Shipping", "in Stock"];

function generateSeoTitle(baseTitle) {
  const prefix = seoPrefixes[Math.floor(Math.random() * seoPrefixes.length)];
  const suffix1 = seoSuffixes[Math.floor(Math.random() * seoSuffixes.length)];
  let suffix2 = seoSuffixes[Math.floor(Math.random() * seoSuffixes.length)];
  while (suffix1 === suffix2) {
    suffix2 = seoSuffixes[Math.floor(Math.random() * seoSuffixes.length)];
  }
  return `${prefix} ${baseTitle} ${suffix1} ${suffix2}`;
}

async function main() {
  const sb = getSupabase();

  // 1. Fetch current categories and products
  console.log("Fetching existing data...");
  const { data: oldCategories } = await sb.from('Category').select('*');
  const { data: products } = await sb.from('Product').select('*');

  // 2. Insert new AliExpress categories
  console.log("Inserting AliExpress categories...");
  const newCatMap = {};
  for (const cat of aliCategories) {
    const slug = cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const catData = {
      id: newId(),
      name: cat.name,
      slug: slug,
      image: cat.image,
      description: `Shop AliExpress top deals in ${cat.name}`
    };
    await sb.from('Category').insert(catData);
    newCatMap[cat.name] = catData.id;
  }

  // 3. Update products
  console.log("Transforming products to AliExpress style...");
  let count = 0;
  for (const p of products || []) {
    // Find the old category name
    const oldCat = oldCategories.find(c => c.id === p.categoryId);
    const oldCatName = oldCat ? oldCat.name : 'Consumer Electronics';

    // Map to new category
    const mappedName = categoryMapping[oldCatName] || 'Consumer Electronics';
    const newCategoryId = newCatMap[mappedName];

    // Generate SEO title
    const seoTitle = generateSeoTitle(p.title);

    // Inflate compareAtPrice to simulate massive flash sales
    const discountFactor = (Math.random() * 2) + 2; // Between 2x and 4x
    const newComparePrice = Math.round(p.price * discountFactor);

    await sb.from('Product').update({
      categoryId: newCategoryId,
      title: seoTitle,
      compareAtPrice: newComparePrice,
      slug: seoTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').substring(0, 100) // Keep slugs reasonable
    }).eq('id', p.id);

    count++;
  }

  // 4. Delete old categories
  console.log("Cleaning up old categories...");
  for (const oc of oldCategories || []) {
    await sb.from('Category').delete().eq('id', oc.id);
  }

  console.log(`Successfully transformed ${count} products into AliExpress-style listings!`);
}

main().catch(console.error);
