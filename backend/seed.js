import './src/load-env.js';
import bcrypt from 'bcryptjs';
import { getSupabase } from './src/lib/supabase.js';
import { newId } from './src/lib/ids.js';
import { slugify } from './src/utils/slugify.js';

async function hash(p) {
  return bcrypt.hash(p, 12);
}

function nowIso() {
  return new Date().toISOString();
}

const SENT = '__SEED_CLEAR__';

async function clearAll(sb) {
  const byId = async (table) => {
    const { error } = await sb.from(table).delete().neq('id', SENT);
    if (error) console.warn('clear', table, error.message);
  };
  await byId('OrderLineItem');
  await byId('OrderSuborder');
  await byId('Order');
  await byId('Review');
  await byId('CartItem');
  await byId('Cart');
  const { error: wpErr } = await sb.from('WishlistProduct').delete().neq('wishlistId', SENT);
  if (wpErr) console.warn('clear WishlistProduct', wpErr.message);
  await byId('Wishlist');
  await byId('Notification');
  await byId('Message');
  await byId('Product');
  await byId('Coupon');
  await byId('Vendor');
  await byId('Category');
  await byId('User');
}

async function seed() {
  const sb = getSupabase();
  await clearAll(sb);

  const ts = nowIso();
  const adminId = newId();
  const customerId = newId();

  // 1. Create Base Users (Admin & Customer)
  await sb.from('User').insert([
    {
      id: adminId,
      name: 'Admin User',
      email: 'admin@ktu-emarket.local',
      password: await hash('Admin12345!'),
      role: 'admin',
      updatedAt: ts,
    },
    {
      id: customerId,
      name: 'Jane Customer',
      email: 'customer@ktu-emarket.local',
      password: await hash('Customer123!'),
      role: 'customer',
      updatedAt: ts,
    },
  ]);

  // 2. Create 5 Vendors
  const vendorStores = [
    { name: 'Luxe Goods Co.', email: 'luxe@ktu-emarket.local', desc: 'Premium curated products for modern living.' },
    { name: 'Tech Haven', email: 'tech@ktu-emarket.local', desc: 'Your one-stop shop for electronics.' },
    { name: 'Campus Essentials', email: 'campus@ktu-emarket.local', desc: 'Everything you need for student life.' },
    { name: 'Fashion Forward', email: 'fashion@ktu-emarket.local', desc: 'Trendy apparel and accessories.' },
    { name: 'Daily Needs', email: 'daily@ktu-emarket.local', desc: 'Groceries, snacks, and daily items.' },
  ];

  const vendors = [];
  for (const store of vendorStores) {
    const userId = newId();
    await sb.from('User').insert({
      id: userId,
      name: store.name,
      email: store.email,
      password: await hash('Vendor123!'),
      role: 'vendor',
      updatedAt: ts,
    });

    const vendorId = newId();
    await sb.from('Vendor').insert({
      id: vendorId,
      userId: userId,
      storeName: store.name,
      slug: `${slugify(store.name)}-${userId.slice(-6)}`,
      description: store.desc,
      approvalStatus: 'approved',
      approvedAt: ts,
      updatedAt: ts,
    });
    vendors.push({ id: vendorId, name: store.name });
  }

  // 3. Create Categories
  const categories = [
    { name: 'Electronics', image: '/images/categories/electronics.png', description: 'Gadgets, laptops, and tech accessories' },
    { name: 'Fashion', image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80', description: 'Apparel, shoes, and accessories' },
    { name: 'Home & Living', image: '/images/categories/home.png', description: 'Home decor, appliances, and living essentials' },
    { name: 'Textbooks & Study Materials', image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80', description: 'Academic books, notes, past questions, and study guides' },
    { name: 'Food & Snacks', image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80', description: 'Homemade meals, snacks, pastries, and beverages' },
    { name: 'Campus Services', image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80', description: 'Tutoring, printing, laundry, and other student services' },
    { name: 'Sports & Fitness', image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80', description: 'Sports gear, gym accessories, and fitness equipment' },
    { name: 'Beauty & Personal Care', image: '/images/categories/beauty.png', description: 'Skincare, haircare, grooming, and wellness products' },
    { name: 'Stationery & Supplies', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80', description: 'Pens, notebooks, art supplies, and office materials' },
    { name: 'Phones & Accessories', image: '/images/categories/phones.png', description: 'Smartphones, cases, chargers, and mobile accessories' },
    { name: 'Furniture & Dorm Essentials', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80', description: 'Bedding, mini-fridges, storage, and dorm room necessities' }
  ];

  const catRecords = categories.map(c => ({ id: newId(), ...c }));
  await sb.from('Category').insert(
    catRecords.map(c => ({
      id: c.id, name: c.name, slug: slugify(c.name), description: c.description, image: c.image
    }))
  );

  // 4. Create Rich Products
  const productTemplates = [
    {
      title: "Ghana National Team Jersey Men's Quick-Dry T-Shirt - Casual Athletic Top",
      description: "Black Star Pattern Ghanaian Cultural Symbol Authentic Fan Style Training Competition Wear - Comfortable Breathable All-Season Casual Athletic Wear.",
      catName: 'Fashion',
      images: [
        "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80", 
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80"
      ],
      price: 85,
      compareAtPrice: 125,
      variants: () => [
        { id: newId(), name: "Size", value: "M" },
        { id: newId(), name: "Size", value: "L" },
        { id: newId(), name: "Size", value: "XL", price: 5 },
        { id: newId(), name: "Color", value: "White", image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80" },
        { id: newId(), name: "Color", value: "Black", image: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80" }
      ]
    },
    {
      title: "Nordic Luxury Household Chairs, Minimalist Backrest Dining Chair",
      description: "Perfect for restaurant, private rooms, banquet, or dining. Sleek Nordic design with premium materials. Exquisite craftsmanship and comfort.",
      catName: 'Home',
      images: [
        "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80", 
        "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=800&q=80"
      ],
      price: 239,
      compareAtPrice: 479,
      variants: () => [
        { id: newId(), name: "Color", value: "Grey Wood", image: "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80" },
        { id: newId(), name: "Color", value: "Classic Orange", image: "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=800&q=80" },
      ]
    },
    {
      title: "Wireless Noise Cancelling Over-Ear Headphones Pro",
      description: "Immersive sound experience with active noise cancellation and 30-hour battery life. Includes premium carrying case.",
      catName: 'Electronics',
      images: [
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80"
      ],
      price: 150,
      compareAtPrice: 200,
      variants: () => [
        { id: newId(), name: "Color", value: "Silver", image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80" },
        { id: newId(), name: "Color", value: "Midnight Black", image: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80" }
      ]
    }
  ];

  const productsData = [];
  
  // Add the curated templates first
  for (const tpl of productTemplates) {
    const cat = catRecords.find(c => c.name === tpl.catName) || catRecords[0];
    const vendor = vendors[Math.floor(Math.random() * vendors.length)];
    productsData.push({
      vendorId: vendor.id,
      categoryId: cat.id,
      title: tpl.title,
      description: tpl.description,
      price: tpl.price,
      compareAtPrice: tpl.compareAtPrice,
      stock: 50,
      featured: true,
      images: tpl.images,
      variants: tpl.variants()
    });
  }

  // Generate additional generic products to fill out the catalog
  for (let v = 0; v < vendors.length; v++) {
    for (let p = 0; p < 7; p++) {
      const cat = catRecords[Math.floor(Math.random() * catRecords.length)];
      const img = cat.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80';
      productsData.push({
        vendorId: vendors[v].id,
        categoryId: cat.id,
        title: `Premium Authentic ${cat.name} Masterpiece by ${vendors[v].name} - Model ${p + 1}X`,
        description: `Experience the finest ${cat.name.toLowerCase()} curated specially by ${vendors[v].name}. Features high-quality materials, extensive durability testing, and an elegant modern design perfect for any lifestyle.`,
        price: Math.floor(Math.random() * 300) + 20,
        compareAtPrice: Math.random() > 0.6 ? Math.floor(Math.random() * 400) + 350 : null,
        stock: Math.floor(Math.random() * 50) + 10,
        featured: Math.random() > 0.8,
        images: [cat.image || img],
        variants: []
      });
    }
  }

  for (const p of productsData) {
    const pid = newId();
    const tmpSlug = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await sb.from('Product').insert({
      id: pid,
      vendorId: p.vendorId,
      categoryId: p.categoryId,
      title: p.title,
      slug: tmpSlug,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compareAtPrice ?? null,
      stock: p.stock,
      featured: p.featured,
      images: p.images,
      variants: p.variants || [],
      updatedAt: ts,
    });
    const slug = `${slugify(p.title)}-${pid.slice(-6)}`;
    await sb.from('Product').update({ slug, updatedAt: nowIso() }).eq('id', pid);
  }

  // 5. Coupon
  await sb.from('Coupon').insert({
    id: newId(),
    code: 'WELCOME10',
    description: '10% off your first order',
    discountType: 'percent',
    discountValue: 10,
    minOrderAmount: 40,
    active: true,
    updatedAt: ts,
  });

  console.log('--- SEED COMPLETE ---');
  console.log('Admin: admin@ktu-emarket.local / Admin12345!');
  console.log('Customer: customer@ktu-emarket.local / Customer123!');
  console.log('--- VENDOR LOGINS (Password for all: Vendor123!) ---');
  for (const store of vendorStores) {
    console.log(`Store: ${store.name} | Email: ${store.email}`);
  }
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
