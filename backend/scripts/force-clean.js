import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import '../src/load-env.js';

const categoryMappings = [
  { ali: "Phones & Telecommunications", djson: ["smartphones", "mobile-accessories"] },
  { ali: "Computer, Office & Security", djson: ["laptops", "tablets"] },
  { ali: "Consumer Electronics", djson: ["tablets", "smartphones"] },
  { ali: "Jewelry & Watches", djson: ["mens-watches", "womens-watches", "womens-jewellery"] },
  { ali: "Home, Pet & Appliances", djson: ["home-decoration", "furniture", "kitchen-accessories"] },
  { ali: "Bags & Shoes", djson: ["mens-shoes", "womens-shoes", "womens-bags"] },
  { ali: "Beauty, Health & Hair", djson: ["beauty", "fragrances", "skin-care"] },
  { ali: "Supermarket", djson: ["groceries"] },
  { ali: "Women's Fashion", djson: ["womens-dresses", "tops"] },
  { ali: "Men's Fashion", djson: ["mens-shirts", "mens-shoes"] }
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

  console.log("Force cleaning the database (mock orders and products)...");
  
  // 1. Delete all reviews (if any exist) because they reference Product
  await sb.from('Review').delete().not('id', 'is', null);

  // 2. Delete Wishlists
  await sb.from('Wishlist').delete().not('id', 'is', null);

  // 3. Delete all order line items, then vendor orders, then orders
  await sb.from('OrderLineItem').delete().not('id', 'is', null);
  await sb.from('OrderVendor').delete().not('id', 'is', null);
  await sb.from('Order').delete().not('id', 'is', null);

  // 4. Delete cart items
  await sb.from('CartItem').delete().not('id', 'is', null);

  // 5. Now delete all products securely
  console.log("Deleting all products...");
  const { error: pErr } = await sb.from('Product').delete().not('id', 'is', null);
  if (pErr) console.error("Error deleting products:", pErr);

  // Re-fetch all products just to be sure they are gone
  const { data: remainingProducts } = await sb.from('Product').select('id');
  if (remainingProducts && remainingProducts.length > 0) {
     for (const rp of remainingProducts) {
        await sb.from('Product').delete().eq('id', rp.id);
     }
  }

  // Get active vendors
  const { data: vendors } = await sb.from('Vendor').select('id');
  if (!vendors || vendors.length === 0) throw new Error("No vendors found");
  
  // Get categories
  const { data: categories } = await sb.from('Category').select('*');
  if (!categories || categories.length === 0) throw new Error("No categories found");

  let insertedCount = 0;

  console.log("Inserting completely new products mapped strictly to categories...");
  for (const mapping of categoryMappings) {
    const dbCategory = categories.find(c => c.name === mapping.ali);
    if (!dbCategory) continue;

    console.log(`Fetching diverse items for ${mapping.ali}...`);
    let dummyProducts = [];
    
    for (const djsonCat of mapping.djson) {
      try {
        const res = await fetch(`https://dummyjson.com/products/category/${djsonCat}?limit=3`);
        if (res.ok) {
          const data = await res.json();
          if (data.products) {
            dummyProducts.push(...data.products);
          }
        }
      } catch(e) {
        console.error(`Error fetching from dummyjson for ${djsonCat}`);
      }
    }
    
    // Take exactly 5 diverse products from the combined array
    dummyProducts = dummyProducts.slice(0, 5);
    
    const vendorId = vendors[insertedCount % vendors.length].id;
    
    for (const p of dummyProducts) {
      const id = newId();
      const basePrice = Math.round(p.price * 10);
      const compareAtPrice = Math.round(basePrice * ((Math.random() * 2) + 2)); 
      const seoTitle = generateSeoTitle(p.title);
      
      const variants = [];
      if (p.category === 'smartphones' || p.category === 'laptops') {
         variants.push({ id: newId(), name: 'Storage', options: ['128GB', '256GB', '512GB'] });
         variants.push({ id: newId(), name: 'Color', options: ['Black', 'Silver'] });
      } else if (p.category && (p.category.includes('shirts') || p.category.includes('dresses'))) {
         variants.push({ id: newId(), name: 'Size', options: ['S', 'M', 'L', 'XL'] });
         variants.push({ id: newId(), name: 'Color', options: ['Red', 'Blue', 'Black'] });
      } else if (p.category && p.category.includes('shoes')) {
         variants.push({ id: newId(), name: 'Size', options: ['40', '41', '42', '43'] });
      } else {
         variants.push({ id: newId(), name: 'Ships From', options: ['China', 'United States', 'Spain'] });
      }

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
        images: p.images && p.images.length > 0 ? p.images : [p.thumbnail],
        variants: variants
      };
      
      const { error: insErr } = await sb.from('Product').insert(dbProduct);
      if (insErr) {
          console.error("Insert error:", insErr);
      } else {
          insertedCount++;
      }
    }
  }

  console.log(`Successfully completed force clean and inserted ${insertedCount} perfectly mapped products!`);
}

main().catch(console.error);
