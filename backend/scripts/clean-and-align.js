import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

const categoryMappings = [
  { ali: "Phones & Telecommunications", djson: "smartphones" },
  { ali: "Computer, Office & Security", djson: "laptops" },
  { ali: "Consumer Electronics", djson: "tablets" },
  { ali: "Jewelry & Watches", djson: "mens-watches" },
  { ali: "Home, Pet & Appliances", djson: "home-decoration" },
  { ali: "Bags & Shoes", djson: "mens-shoes" },
  { ali: "Beauty, Health & Hair", djson: "beauty" },
  { ali: "Automobiles & Motorcycles", djson: "motorcycle" },
  { ali: "Women's Fashion", djson: "womens-dresses" },
  { ali: "Men's Fashion", djson: "mens-shirts" }
];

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

  console.log("Safely deleting ALL existing products and variants...");
  // First delete variants to satisfy foreign key constraints
  const { error: variantError } = await sb.from('ProductVariant').delete().not('id', 'is', null);
  if (variantError) console.error("Variant delete error:", variantError);
  
  // Then delete products
  const { error: productError } = await sb.from('Product').delete().not('id', 'is', null);
  if (productError) {
    console.error("Product delete error:", productError);
    // If it still fails, let's fetch all and delete one by one
    const { data: allP } = await sb.from('Product').select('id');
    for (const p of allP || []) {
      await sb.from('Product').delete().eq('id', p.id);
    }
  }

  // Get active vendors
  const { data: vendors } = await sb.from('Vendor').select('id');
  if (!vendors || vendors.length === 0) throw new Error("No vendors found");
  
  // Get categories
  const { data: categories } = await sb.from('Category').select('*');
  if (!categories || categories.length === 0) throw new Error("No categories found");

  let insertedCount = 0;

  for (const mapping of categoryMappings) {
    const dbCategory = categories.find(c => c.name === mapping.ali);
    if (!dbCategory) continue;

    console.log(`Fetching 5 ${mapping.djson} for ${mapping.ali}...`);
    const res = await fetch(`https://dummyjson.com/products/category/${mapping.djson}?limit=5`);
    const data = await res.json();
    
    if (data && data.products) {
      const vendorId = vendors[insertedCount % vendors.length].id;
      
      for (const p of data.products) {
        const id = newId();
        const basePrice = Math.round(p.price * 10);
        const compareAtPrice = Math.round(basePrice * ((Math.random() * 2) + 2)); 
        const seoTitle = generateSeoTitle(p.title);
        
        const dbProduct = {
          id,
          vendorId,
          categoryId: dbCategory.id,
          title: seoTitle,
          slug: id,
          description: p.description,
          price: basePrice,
          compareAtPrice: compareAtPrice,
          stock: p.stock || 50,
          status: 'active',
          images: p.images && p.images.length > 0 ? p.images : [p.thumbnail]
        };
        
        await sb.from('Product').insert(dbProduct);
        
        // Add variants
        const variants = [];
        if (p.category === 'smartphones' || p.category === 'laptops') {
           variants.push({ id: newId(), productId: id, name: 'Storage', options: ['128GB', '256GB', '512GB'] });
           variants.push({ id: newId(), productId: id, name: 'Color', options: ['Black', 'Silver'] });
        } else if (p.category.includes('shirts') || p.category.includes('dresses')) {
           variants.push({ id: newId(), productId: id, name: 'Size', options: ['S', 'M', 'L', 'XL'] });
           variants.push({ id: newId(), productId: id, name: 'Color', options: ['Red', 'Blue', 'Black'] });
        } else if (p.category.includes('shoes')) {
           variants.push({ id: newId(), productId: id, name: 'Size', options: ['40', '41', '42', '43'] });
        } else {
           variants.push({ id: newId(), productId: id, name: 'Ships From', options: ['China', 'United States', 'Spain'] });
        }
        
        for (const v of variants) {
           await sb.from('ProductVariant').insert(v);
        }
        
        insertedCount++;
      }
    }
  }

  console.log(`Successfully deleted old products and inserted ${insertedCount} perfect products!`);
}

main().catch(console.error);
