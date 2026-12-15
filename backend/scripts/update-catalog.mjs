import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';

dotenv.config({ path: path.resolve('./.env') });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function run() {
  const { data: vendors } = await sb.from('Vendor').select('id').eq('approvalStatus', 'approved').limit(1);
  if (!vendors || vendors.length === 0) {
    console.error('No approved vendor found.');
    return;
  }
  const vendorId = vendors[0].id;

  const { data: cats } = await sb.from('Category').select('id, name');
  if (!cats || cats.length === 0) {
    console.error('No categories found.');
    return;
  }
  
  const getCatId = (keywords) => {
    const cat = cats.find(c => keywords.some(k => c.name.toLowerCase().includes(k)));
    return cat ? cat.id : cats[0].id;
  };

  const techCat = getCatId(['electronic', 'phone', 'tech']);
  const homeCat = getCatId(['home', 'furniture', 'living']);
  const beautyCat = getCatId(['beauty', 'personal care']);
  const foodCat = getCatId(['food', 'snack']);
  const fashionCat = getCatId(['fashion', 'apparel', 'accessories']);

  const ts = new Date().toISOString();

  const products = [
    {
      id: crypto.randomUUID(),
      vendorId,
      categoryId: techCat,
      title: "Ultra-Slim Power Bank, 10000mAh Portable Charger, Fast Charging Battery Pack, Dual USB Output",
      slug: "power-bank-" + Date.now(),
      description: "High-capacity power bank perfect for travel. Features dual USB outputs for charging two devices simultaneously.",
      price: 150,
      compareAtPrice: 190,
      stock: 200,
      sku: "TECH-PB-01",
      images: [
        "https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?w=500&q=80",
        "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=500&q=80",
        "https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=500&q=80",
        "https://images.unsplash.com/photo-1614944983057-01b31278bd55?w=500&q=80"
      ],
      variants: [
        { id: "pb1", name: "Color", value: "Space Gray", colorCode: "#4a4a4a", image: "https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?w=500&q=80" },
        { id: "pb2", name: "Color", value: "Rose Gold", colorCode: "#b76e79", image: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=500&q=80" },
        { id: "pb3", name: "Color", value: "Midnight Blue", colorCode: "#191970", image: "https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=500&q=80" },
        { id: "pb4", name: "Color", value: "Matte Black", colorCode: "#000000", image: "https://images.unsplash.com/photo-1614944983057-01b31278bd55?w=500&q=80" }
      ],
      featured: true,
      active: true,
      averageRating: 4.5,
      reviewCount: 312,
      updatedAt: ts,
      createdAt: ts
    },
    {
      id: crypto.randomUUID(),
      vendorId,
      categoryId: homeCat,
      title: "Modern Minimalist Desk Lamp, Dimmable LED Reading Light, Adjustable Gooseneck, Eye-Caring Office Illumination",
      slug: "desk-lamp-" + Date.now(),
      description: "Sleek desk lamp with eye-caring LED technology. 3 color modes and stepless dimming for perfect lighting.",
      price: 210,
      compareAtPrice: 280,
      stock: 80,
      sku: "HOME-DL-02",
      images: [
        "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80",
        "https://images.unsplash.com/photo-1513506003901-1e6a229e9d15?w=500&q=80",
        "https://images.unsplash.com/photo-1521742461324-4c8d50f55b9a?w=500&q=80"
      ],
      variants: [
        { id: "dl1", name: "Finish", value: "Matte White", colorCode: "#ffffff", image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80" },
        { id: "dl2", name: "Finish", value: "Brushed Nickel", colorCode: "#b0c4de", image: "https://images.unsplash.com/photo-1513506003901-1e6a229e9d15?w=500&q=80" },
        { id: "dl3", name: "Finish", value: "Matte Black", colorCode: "#000000", image: "https://images.unsplash.com/photo-1521742461324-4c8d50f55b9a?w=500&q=80" }
      ],
      featured: true,
      active: true,
      averageRating: 4.8,
      reviewCount: 154,
      updatedAt: ts,
      createdAt: ts
    },
    {
      id: crypto.randomUUID(),
      vendorId,
      categoryId: beautyCat,
      title: "Organic Hydrating Facial Serum, Vitamin C & Hyaluronic Acid Blend, Daily Skincare Treatment, Anti-Aging Formula",
      slug: "facial-serum-" + Date.now(),
      description: "Powerful anti-aging serum that brightens and hydrates. Made with natural, cruelty-free ingredients.",
      price: 125,
      compareAtPrice: 150,
      stock: 300,
      sku: "BEAUTY-SR-03",
      images: [
        "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80"
      ],
      variants: [
        { id: "fs1", name: "Volume", value: "30ml", price: 0 },
        { id: "fs2", name: "Volume", value: "50ml", price: 40 },
        { id: "fs3", name: "Volume", value: "100ml", price: 85 }
      ],
      featured: false,
      active: true,
      averageRating: 4.9,
      reviewCount: 890,
      updatedAt: ts,
      createdAt: ts
    },
    {
      id: crypto.randomUUID(),
      vendorId,
      categoryId: foodCat,
      title: "Artisan Roasted Coffee Beans, Single-Origin Arabica, Rich Dark Roast, Freshly Ground Morning Brew",
      slug: "coffee-beans-" + Date.now(),
      description: "Premium single-origin coffee beans roasted to perfection. A bold, rich flavor to start your morning right.",
      price: 65,
      compareAtPrice: 80,
      stock: 150,
      sku: "FOOD-CB-04",
      images: [
        "https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=500&q=80",
        "https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=500&q=80",
        "https://images.unsplash.com/photo-1587734195503-904fca47e0e9?w=500&q=80"
      ],
      variants: [
        { id: "cb1", name: "Roast", value: "Dark Roast", image: "https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=500&q=80" },
        { id: "cb2", name: "Roast", value: "Medium Roast", image: "https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=500&q=80" },
        { id: "cb3", name: "Roast", value: "Caramel Infusion", price: 15, image: "https://images.unsplash.com/photo-1587734195503-904fca47e0e9?w=500&q=80" }
      ],
      featured: true,
      active: true,
      averageRating: 4.7,
      reviewCount: 520,
      updatedAt: ts,
      createdAt: ts
    },
    {
      id: crypto.randomUUID(),
      vendorId,
      categoryId: fashionCat,
      title: "Classic Aviator Sunglasses, Polarized UV400 Protection, Lightweight Metal Frame, Vintage Summer Eyewear",
      slug: "aviator-sunglasses-" + Date.now(),
      description: "Timeless aviator style with polarized lenses to eliminate glare. 100% UV400 protection.",
      price: 95,
      compareAtPrice: 120,
      stock: 60,
      sku: "ACC-AS-05",
      images: [
        "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500&q=80",
        "https://images.unsplash.com/photo-1572635196237-14b3f281501f?w=500&q=80",
        "https://images.unsplash.com/photo-1483412033650-1015dce1591e?w=500&q=80"
      ],
      variants: [
        { id: "as1", name: "Style", value: "Gold Frame / Green Lens", image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500&q=80" },
        { id: "as2", name: "Style", value: "Silver Frame / Blue Lens", image: "https://images.unsplash.com/photo-1572635196237-14b3f281501f?w=500&q=80" },
        { id: "as3", name: "Style", value: "Black Frame / Grey Lens", image: "https://images.unsplash.com/photo-1483412033650-1015dce1591e?w=500&q=80" }
      ],
      featured: false,
      active: true,
      averageRating: 4.4,
      reviewCount: 95,
      updatedAt: ts,
      createdAt: ts
    }
  ];

  for (const p of products) {
    const { data, error } = await sb.from('Product').insert([p]).select('id, slug').single();
    if (error) {
      console.error('Failed to insert product:', error);
    } else {
      console.log('Inserted:', data.slug);
    }
  }

  console.log('Done inserting 5 new diverse products!');
}

run();
