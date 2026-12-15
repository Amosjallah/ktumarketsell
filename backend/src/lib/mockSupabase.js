import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Bundled copy (backend/mock-db.json) first, then the legacy repo-root location. */
const SEED_CANDIDATES = [
  path.resolve(__dirname, '../../mock-db.json'),
  path.resolve(__dirname, '../../../mock-db.json'),
];

function resolveSeedFile() {
  const explicit = process.env.MOCK_DB_FILE;
  if (explicit && fs.existsSync(explicit)) return explicit;
  return SEED_CANDIDATES.find((p) => fs.existsSync(p)) || SEED_CANDIDATES[0];
}

/**
 * Serverless hosts (Vercel) ship a read-only filesystem, so seed a writable copy in the
 * temp directory once per instance instead of writing next to the bundled file.
 */
function resolveDbFile() {
  const seed = resolveSeedFile();
  if (process.env.VERCEL !== '1') return seed;
  const tmpFile = path.join(os.tmpdir(), 'ktu-mock-db.json');
  try {
    if (!fs.existsSync(tmpFile)) fs.copyFileSync(seed, tmpFile);
    return tmpFile;
  } catch (e) {
    console.error('Could not prepare a writable mock DB copy, using the bundled file:', e);
    return seed;
  }
}

const DB_FILE = resolveDbFile();

const TABLES = [
  'User', 'Vendor', 'Category', 'Product', 'Review', 'Cart', 'CartItem',
  'Order', 'OrderSuborder', 'OrderLineItem', 'Wishlist', 'WishlistProduct',
  'Coupon', 'Notification', 'Message'
];

function nowIso() {
  return new Date().toISOString();
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

class MockSupabaseDb {
  constructor() {
    this.data = {};
    for (const t of TABLES) {
      this.data[t] = [];
    }
    this.load();
    if (this.isEmpty()) {
      this.seedSync();
    }
  }

  load() {
    const BAK_FILE = `${DB_FILE}.bak`;
    let loaded = false;

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.data = parsed;
          loaded = true;
        }
      } catch (e) {
        console.error('Failed to load primary mock DB, checking backup:', e);
      }
    }

    if (!loaded && fs.existsSync(BAK_FILE)) {
      try {
        const raw = fs.readFileSync(BAK_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.data = parsed;
          loaded = true;
          console.log('Successfully restored mock DB from backup file.');
        }
      } catch (e) {
        console.error('Failed to load backup mock DB:', e);
      }
    }

    // Ensure all tables exist in loaded data
    for (const t of TABLES) {
      if (!Array.isArray(this.data[t])) this.data[t] = [];
    }
  }

  save() {
    const BAK_FILE = `${DB_FILE}.bak`;
    try {
      const jsonStr = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(DB_FILE, jsonStr, 'utf8');
      fs.writeFileSync(BAK_FILE, jsonStr, 'utf8');
    } catch (e) {
      console.error('Failed to save mock DB:', e);
    }
  }

  isEmpty() {
    return !this.data['User'] || this.data['User'].length === 0 || !this.data['Product'] || this.data['Product'].length === 0;
  }

  mergeSeedTable(tableName, defaultItems) {
    if (!Array.isArray(this.data[tableName])) {
      this.data[tableName] = [];
    }
    const existingIds = new Set(this.data[tableName].map(item => item.id || item._id));
    for (const item of defaultItems) {
      if (!existingIds.has(item.id)) {
        this.data[tableName].push(item);
      }
    }
  }

  seedSync() {
    console.log('Seeding mock database...');
    const ts = nowIso();
    const adminId = '34b316ed-98fa-4789-86b9-c788c556220f';
    const vendorUserId = 'd386c015-e569-47a2-af0d-f9655c10ecb9';
    const customerId = '25052382-5d58-4fc0-ae98-a42b3b1002ed';

    const hash = (pwd) => bcrypt.hashSync(pwd, 10);

    const defaultUsers = [
      {
        id: adminId,
        name: 'Admin User',
        email: 'admin@ktu-emarket.local',
        password: hash('Admin12345!'),
        role: 'admin',
        avatar: '',
        phone: '',
        country: '',
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: vendorUserId,
        name: 'Luxe Goods Co.',
        email: 'vendor@ktu-emarket.local',
        password: hash('Vendor123!'),
        role: 'vendor',
        avatar: '',
        phone: '',
        country: '',
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: customerId,
        name: 'Jane Customer',
        email: 'customer@ktu-emarket.local',
        password: hash('Customer123!'),
        role: 'customer',
        avatar: '',
        phone: '',
        country: '',
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'u-luxury-fashion-001',
        name: 'Luxury Fashion Hub',
        email: 'luxuryfashion@ktu-emarket.local',
        password: hash('Vendor123!'),
        role: 'vendor',
        avatar: '/images/categories/womens.png',
        phone: '0500001122',
        country: 'Ghana',
        createdAt: ts,
        updatedAt: ts,
      },
    ];
    this.mergeSeedTable('User', defaultUsers);

    const vendorId = 'd463949f-a2ff-47fb-9321-7f342c9d9aa3';
    const defaultVendors = [
      {
        id: vendorId,
        userId: vendorUserId,
        storeName: 'Luxe Goods Co.',
        slug: 'luxe-goods-co-10ecb9',
        description: 'Premium curated products for modern living.',
        logo: '',
        banner: '',
        approvalStatus: 'approved',
        rejectionReason: '',
        approvedAt: ts,
        whatsappNumber: '0240000000',
        commissionOverridePercent: null,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'v-store-luxury-001',
        userId: 'u-luxury-fashion-001',
        storeName: 'Luxury Fashion Hub',
        slug: 'luxury-fashion-hub-5a936b',
        description: 'Exclusive luxury apparel, high-fashion apparel, designer sneakers, silk dresses, hand-crafted leather bags, and premium accessories.',
        logo: '/images/categories/womens.png',
        banner: '/images/hero/fashion.png',
        approvalStatus: 'approved',
        rejectionReason: '',
        approvedAt: ts,
        whatsappNumber: '0500001122',
        commissionOverridePercent: null,
        createdAt: ts,
        updatedAt: ts,
      }
    ];

    const catIds = Array.from({ length: 11 }, () => crypto.randomUUID());
    this.data['Category'] = [
      { id: catIds[0], name: 'Electronics', slug: 'electronics', description: 'Gadgets, laptops, and tech accessories', image: '/images/categories/electronics.png', parentId: null },
      { id: catIds[1], name: 'Fashion', slug: 'fashion', description: 'Apparel, shoes, and accessories', image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80', parentId: null },
      { id: catIds[2], name: 'Home & Living', slug: 'home-living', description: 'Home decor, appliances, and living essentials', image: '/images/categories/home.png', parentId: null },
      { id: catIds[3], name: 'Textbooks & Study Materials', slug: 'textbooks-study-materials', description: 'Academic books, notes, past questions, and study guides', image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80', parentId: null },
      { id: catIds[4], name: 'Food & Snacks', slug: 'food-snacks', description: 'Homemade meals, snacks, pastries, and beverages', image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80', parentId: null },
      { id: catIds[5], name: 'Campus Services', slug: 'campus-services', description: 'Tutoring, printing, laundry, and other student services', image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80', parentId: null },
      { id: catIds[6], name: 'Sports & Fitness', slug: 'sports-fitness', description: 'Sports gear, gym accessories, and fitness equipment', image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80', parentId: null },
      { id: catIds[7], name: 'Beauty & Personal Care', slug: 'beauty-personal-care', description: 'Skincare, haircare, grooming, and wellness products', image: '/images/categories/beauty.png', parentId: null },
      { id: catIds[8], name: 'Stationery & Supplies', slug: 'stationery-supplies', description: 'Pens, notebooks, art supplies, and office materials', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80', parentId: null },
      { id: catIds[9], name: 'Phones & Accessories', slug: 'phones-accessories', description: 'Smartphones, cases, chargers, and mobile accessories', image: '/images/categories/phones.png', parentId: null },
      { id: catIds[10], name: 'Furniture & Dorm Essentials', slug: 'furniture-dorm-essentials', description: 'Bedding, mini-fridges, storage, and dorm room necessities', image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80', parentId: null },
    ];

    const productsData = [
      {
        categoryId: catIds[0],
        title: "Wireless Noise-Canceling Over-Ear Bluetooth Headphones Pro — 40H Battery Life, Deep Bass & Studio HD Audio",
        description: "Studio-grade sound with 40h battery life and active noise cancellation.",
        price: 199.99,
        compareAtPrice: 249.99,
        stock: 50,
        featured: true,
        images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80","/images/products/headphones_silver.png","/images/products/headphones_navy.png"],
        variants: [
          {
                    "id": "v-headphone-black",
                    "name": "Color",
                    "value": "Matte Black Edition",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-headphone-silver",
                    "name": "Color",
                    "value": "Silver White Edition",
                    "price": 15,
                    "image": "/images/products/headphones_silver.png"
          },
          {
                    "id": "v-headphone-blue",
                    "name": "Color",
                    "value": "Midnight Navy Edition",
                    "price": 15,
                    "image": "/images/products/headphones_navy.png"
          },
          {
                    "id": "v-headphone-warr-1",
                    "name": "Protection Plan",
                    "value": "Standard 1-Year Warranty",
                    "price": 0
          },
          {
                    "id": "v-headphone-warr-2",
                    "name": "Protection Plan",
                    "value": "2-Year Premium Accidental Coverage",
                    "price": 25
          }
]
      },
      {
        categoryId: catIds[0],
        title: "TWS Noise-Cancelling Wireless Bluetooth 5.3 Earbuds — IPX7 Waterproof Touch Control Headphones with LED Charging Case",
        description: "Compact IPX7 waterproof wireless earbuds with deep bass and charging case.",
        price: 135,
        compareAtPrice: 175,
        stock: 40,
        featured: true,
        images: [
          "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
          "/images/products/earbuds_white.png",
          "/images/products/earbuds_pink.png"
        ],
        variants: [
          { id: "v-earbud-black", name: "Color", value: "Obsidian Black Edition", price: 0, image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80" },
          { id: "v-earbud-white", name: "Color", value: "Pearl White Edition", price: 0, image: "/images/products/earbuds_white.png" },
          { id: "v-earbud-pink", name: "Color", value: "Cyber Neon Pink Edition", price: 5, image: "/images/products/earbuds_pink.png" }
        ]
      },
      {
        categoryId: catIds[1],
        title: "Ghana National Football Team Men's Quick-Dry Athletic Jersey T-Shirt — Black Star Fan Edition & Cultural Star Pattern",
        description: "Black Star Pattern Ghanaian Cultural Symbol Authentic Fan Style Training Competition Wear.",
        price: 85,
        compareAtPrice: 120,
        stock: 120,
        featured: true,
        images: ["/images/products/ghana_jersey.png", "/images/products/ghana_jersey_red.png", "/images/products/ghana_jersey_gold.png"],
        variants: [
          { id: "v-jersey-white", name: "Color", value: "Home White Edition", price: 0, image: "/images/products/ghana_jersey.png" },
          { id: "v-jersey-red", name: "Color", value: "Away Red Edition", price: 0, image: "/images/products/ghana_jersey_red.png" },
          { id: "v-jersey-gold", name: "Color", value: "Third Gold Edition", price: 5, image: "/images/products/ghana_jersey_gold.png" },
          { id: "v-jersey-s", name: "Size", value: "Small (S)", price: 0 },
          { id: "v-jersey-m", name: "Size", value: "Medium (M)", price: 0 },
          { id: "v-jersey-l", name: "Size", value: "Large (L)", price: 0 },
          { id: "v-jersey-xl", name: "Size", value: "Extra Large (XL)", price: 10 }
        ]
      },
      {
        categoryId: catIds[2],
        title: "Nordic Minimalist Ceramic Table Desk Lamp — Warm Ambient Dimmable Lighting for Hostel Rooms & Living Decor",
        description: "Warm ambient lighting for study desks and hostel rooms.",
        price: 65,
        compareAtPrice: 90,
        stock: 30,
        featured: true,
        images: ["/images/products/lamp_warm.png", "/images/products/lamp_daylight.png", "/images/products/lamp_sunset.png"],
        variants: [
          { id: "v-lamp-warm", name: "Light Mode", value: "Warm Ambient Yellow (2700K)", price: 0, image: "/images/products/lamp_warm.png" },
          { id: "v-lamp-daylight", name: "Light Mode", value: "Cool Daylight White (6000K)", price: 5, image: "/images/products/lamp_daylight.png" },
          { id: "v-lamp-sunset", name: "Light Mode", value: "Sunset Glow RGB Mode", price: 10, image: "/images/products/lamp_sunset.png" }
        ]
      },
      {
        categoryId: catIds[3],
        title: "KTU Tertiary Engineering Mathematics Vol 2 Comprehensive Textbook — Calculus, Differential Equations & Linear Algebra",
        description: "Comprehensive textbook covering calculus, linear algebra, and differential equations for tertiary students.",
        price: 75,
        compareAtPrice: 95,
        stock: 40,
        featured: true,
        images: ["https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-book-paper",
                    "name": "Format",
                    "value": "Paperback Student Edition",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-book-hard",
                    "name": "Format",
                    "value": "Hardcover Collector Edition",
                    "price": 20,
                    "image": "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80"
          }
]
      },
      {
        categoryId: catIds[4],
        title: "Fresh Campus Ghanaian Jollof Rice & Spicy Grilled Chicken Combo — Served with Fried Plantains & Shito Sauce",
        description: "Freshly prepared spicy Ghanaian Jollof rice served with grilled chicken and fried plantains.",
        price: 35,
        compareAtPrice: null,
        stock: 100,
        featured: true,
        images: ["/products/ghanaian_jollof_chicken_combo_1.jpg", "/products/ghanaian_jollof_chicken_combo_2.jpg"],
        variants: [
          {
                    "id": "v-jollof-reg",
                    "name": "Portion Size",
                    "value": "Regular Student Plate",
                    "price": 0,
                    "image": "/products/ghanaian_jollof_chicken_combo_1.jpg"
          },
          {
                    "id": "v-jollof-jumbo",
                    "name": "Portion Size",
                    "value": "Jumbo Party Pack (+Double Chicken & Extra Plantain)",
                    "price": 20,
                    "image": "/products/ghanaian_jollof_chicken_combo_2.jpg"
          }
]
      },
      {
        categoryId: catIds[5],
        title: "Express Campus Student Laundry & Dry Cleaning Wash-and-Fold Service Token — 24-Hour Doorstep Pickup & Delivery",
        description: "Doorstep laundry service pickup and return within 24 hours for hostel residents.",
        price: 50,
        compareAtPrice: 65,
        stock: 200,
        featured: false,
        images: ["https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-laundry-std",
                    "name": "Service Tier",
                    "value": "Standard Wash & Fold (10KG Load)",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-laundry-exp",
                    "name": "Service Tier",
                    "value": "Express Premium Dry Cleaning & Ironing",
                    "price": 25,
                    "image": "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&w=800&q=80"
          }
]
      },
      {
        categoryId: catIds[6],
        title: "Adjustable Home & Hostel Fitness Dumbbell Set with Heavy-Duty Resistance Bands — Non-Slip Grip Gym Workout Kit",
        description: "Durable workout set for hostel workouts and outdoor campus training.",
        price: 110,
        compareAtPrice: 150,
        stock: 25,
        featured: true,
        images: ["https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-dumbbell-15kg",
                    "name": "Weight Set",
                    "value": "15KG Total Set",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-dumbbell-20kg",
                    "name": "Weight Set",
                    "value": "20KG Total Set + Barbell Connector",
                    "price": 35,
                    "image": "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80"
          }
]
      },
      {
        categoryId: catIds[7],
        title: "100% Pure Organic Unrefined Ghanaian Raw Shea Butter (500g) — Natural Moisturizing Cream for Radiant Skin & Hair",
        description: "100% natural raw shea butter for glowing skin and healthy hair.",
        price: 45,
        compareAtPrice: 60,
        stock: 80,
        featured: true,
        images: ["https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80","/images/products/shea_vanilla.png","/images/products/shea_lavender.png"],
        variants: [
          {
                    "id": "v-shea-raw",
                    "name": "Scent Blend",
                    "value": "Unscented Raw Ivory",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-shea-vanilla",
                    "name": "Scent Blend",
                    "value": "Sweet Vanilla Extract Blend",
                    "price": 5,
                    "image": "/images/products/shea_vanilla.png"
          },
          {
                    "id": "v-shea-lavender",
                    "name": "Scent Blend",
                    "value": "Lavender & Tea Tree Oil Blend",
                    "price": 5,
                    "image": "/images/products/shea_lavender.png"
          }
]
      },
      {
        categoryId: catIds[9],
        title: "65W GaN Ultra-Fast USB-C Dual Port Wall Power Adapter — Multi-Device Fast Charger for Laptops, iPhones & Androids",
        description: "Ultra-fast charger for laptops, MacBooks, iPhones, and Android smartphones.",
        price: 95,
        compareAtPrice: 130,
        stock: 60,
        featured: true,
        images: ["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80"],
        variants: []
      },
      {
        categoryId: catIds[10],
        title: "Ergonomic Portable Folding Wooden Dorm Lap Desk & Bed Tray — Built-In Tablet Holder & Cup Stand for Studying",
        description: "Lightweight portable wooden desk for studying and using laptops in bed.",
        price: 120,
        compareAtPrice: 160,
        stock: 35,
        featured: true,
        images: ["https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-desk-bamboo",
                    "name": "Wood Finish",
                    "value": "Natural Bamboo Wood",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-desk-walnut",
                    "name": "Wood Finish",
                    "value": "Dark Walnut Grain Finish",
                    "price": 10,
                    "image": "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80"
          }
]
      },
      {
        categoryId: catIds[0],
        title: "Waterproof Smart Fitness Tracker Watch — Continuous Heart Rate Monitor, Sleep Tracking, Step Counter & Call Alerts",
        description: "Waterproof smartwatch with sleep tracking, step counter, and call notifications.",
        price: 140,
        compareAtPrice: 180,
        stock: 45,
        featured: false,
        images: ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-watch-black",
                    "name": "Strap Material",
                    "value": "Silicone Sport Strap (Black)",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-watch-silver",
                    "name": "Strap Material",
                    "value": "Stainless Steel Mesh (Silver)",
                    "price": 15,
                    "image": "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-watch-leather",
                    "name": "Strap Material",
                    "value": "Executive Genuine Leather (Brown)",
                    "price": 20,
                    "image": "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80"
          }
]
      },
      {
        categoryId: catIds[1],
        title: "Unisex Oversized Heavyweight Cotton Fleece Streetwear Hoodie — Ultra-Soft Warm Pullover Sweatshirt with Kangaroo Pocket",
        description: "Cozy fleece hoodie crafted with premium cotton blend for chilly evenings.",
        price: 110,
        compareAtPrice: 145,
        stock: 75,
        featured: false,
        images: ["https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-hoodie-beige",
                    "name": "Color",
                    "value": "Oatmeal Beige Edition",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-hoodie-black",
                    "name": "Color",
                    "value": "Washed Charcoal Black Edition",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-hoodie-green",
                    "name": "Color",
                    "value": "Vintage Forest Green Edition",
                    "price": 5,
                    "image": "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-hoodie-m",
                    "name": "Size",
                    "value": "Medium (M)",
                    "price": 0
          },
          {
                    "id": "v-hoodie-l",
                    "name": "Size",
                    "value": "Large (L)",
                    "price": 0
          },
          {
                    "id": "v-hoodie-xl",
                    "name": "Size",
                    "value": "Extra Large (XL)",
                    "price": 10
          }
]
      },
      {
        categoryId: catIds[3],
        title: "Casio FX-991EX ClassWiz High-Resolution Display Scientific Calculator — 552 Functions for Engineering & Science Courses",
        description: "High-resolution display scientific calculator required for engineering & business courses.",
        price: 160,
        compareAtPrice: 190,
        stock: 50,
        featured: true,
        images: ["https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=800&q=80"],
        variants: [
          {
                    "id": "v-calc-std",
                    "name": "Package Edition",
                    "value": "Standard Calculator Only",
                    "price": 0,
                    "image": "https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=800&q=80"
          },
          {
                    "id": "v-calc-case",
                    "name": "Package Edition",
                    "value": "Calculator + Protective Hard Shell Travel Case",
                    "price": 25,
                    "image": "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=800&q=80"
          }
]
      },
      {
        categoryId: catIds[4],
        title: "Freshly Baked Artisanal Gourmet Doughnuts Box (6-Pack) — Assorted Chocolate Glazed, Custard Stuffed & Sprinkled Treats",
        description: "Assorted glazed and chocolate stuffed doughnuts made daily.",
        price: 40,
        compareAtPrice: 50,
        stock: 30,
        featured: false,
        images: ["/uploads/doughnuts_box.png","/uploads/doughnuts_deluxe.png"],
        variants: [
          {
                    "id": "v-doughnut-glazed",
                    "name": "Flavor Mix",
                    "value": "Classic Glazed & Chocolate Mix",
                    "price": 0,
                    "image": "/uploads/doughnuts_box.png"
          },
          {
                    "id": "v-doughnut-deluxe",
                    "name": "Flavor Mix",
                    "value": "Triple Chocolate & Caramel Stuffed Deluxe Box",
                    "price": 10,
                    "image": "/uploads/doughnuts_deluxe.png"
          }
]
      }
    ];

    this.data['Product'] = [];
    for (const p of productsData) {
      const pid = crypto.randomUUID();
      const slug = `${slugify(p.title)}-${pid.slice(-6)}`;
      this.data['Product'].push({
        id: pid,
        vendorId,
        categoryId: p.categoryId,
        title: p.title,
        slug,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        images: p.images,
        variants: p.variants || [],
        stock: p.stock,
        sku: '',
        featured: p.featured,
        active: true,
        averageRating: 0,
        reviewCount: 0,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    this.data['Coupon'] = [
      {
        id: crypto.randomUUID(),
        code: 'WELCOME10',
        description: '10% off your first order',
        discountType: 'percent',
        discountValue: 10,
        maxUses: null,
        usesCount: 0,
        minOrderAmount: 40,
        expiresAt: null,
        active: true,
        createdAt: ts,
        updatedAt: ts,
      }
    ];

    this.save();
    console.log('Mock database seeded successfully.');
  }
}

const mockDb = new MockSupabaseDb();

class SupabaseQueryBuilder {
  constructor(table, db) {
    this.table = table;
    this.db = db;
    this.filters = [];
    this.orderByField = null;
    this.orderByAsc = true;
    this.limitVal = null;
    this.isSingle = false;
    this.isMaybeSingle = false;
    this.selectFields = '*';
    this.rangeFrom = undefined;
    this.rangeTo = undefined;
  }

  select(fields = '*', options = {}) {
    this.selectFields = fields;
    return this;
  }

  eq(field, val) {
    if (val === null) {
      this.filters.push(row => row[field] === null || row[field] === undefined);
    } else {
      this.filters.push(row => row[field] === val);
    }
    return this;
  }

  is(field, val) {
    if (val === null || val === undefined) {
      this.filters.push(row => row[field] === null || row[field] === undefined);
    } else {
      this.filters.push(row => row[field] === val);
    }
    return this;
  }

  neq(field, val) {
    this.filters.push(row => row[field] !== val);
    return this;
  }

  ilike(field, val) {
    const regexStr = val.replace(/%/g, '.*');
    const regex = new RegExp(`^${regexStr}$`, 'i');
    this.filters.push(row => {
      const v = row[field];
      return v !== undefined && v !== null && regex.test(String(v));
    });
    return this;
  }

  in(field, values) {
    this.filters.push(row => values.includes(row[field]));
    return this;
  }

  or(expr) {
    const parts = expr.split(',');
    const matchers = parts.map(part => {
      const match = part.trim().match(/^([^.]+)\.ilike\.(.+)$/);
      if (match) {
        const field = match[1];
        const pat = match[2];
        const regexStr = pat.replace(/%/g, '.*');
        const regex = new RegExp(`^${regexStr}$`, 'i');
        return (row) => {
          const v = row[field];
          return v !== undefined && v !== null && regex.test(String(v));
        };
      }
      return () => false;
    });
    this.filters.push(row => matchers.some(m => m(row)));
    return this;
  }

  order(field, { ascending = true } = {}) {
    this.orderByField = field;
    this.orderByAsc = ascending;
    return this;
  }

  limit(n) {
    this.limitVal = n;
    return this;
  }

  range(from, to) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  gte(field, val) {
    this.filters.push(row => row[field] >= val);
    return this;
  }

  lte(field, val) {
    this.filters.push(row => row[field] <= val);
    return this;
  }

  insert(recordOrRecords) {
    this._pendingOp = 'insert';
    this._pendingPayload = recordOrRecords;
    return this;
  }

  update(payload) {
    this._pendingOp = 'update';
    this._pendingPayload = payload;
    return this;
  }

  delete() {
    this._pendingOp = 'delete';
    return this;
  }

  upsert(recordOrRecords, options = {}) {
    this._pendingOp = 'upsert';
    this._pendingPayload = recordOrRecords;
    this._pendingOptions = options;
    return this;
  }

  then(resolve, reject) {
    if (this.mockResult !== undefined) {
      resolve({ data: this.mockResult, error: null });
      return;
    }

    let records;
    let skipFilterSortSlice = false;

    if (this._pendingOp) {
      skipFilterSortSlice = true;
      if (this._pendingOp === 'insert') {
        const recordOrRecords = this._pendingPayload;
        const inputRecords = Array.isArray(recordOrRecords) ? recordOrRecords : [recordOrRecords];
        const newRecords = [];
        for (const r of inputRecords) {
          const inserted = { ...r };
          if (!inserted.id) inserted.id = crypto.randomUUID();
          if (!inserted.createdAt) inserted.createdAt = nowIso();
          if (!inserted.updatedAt) inserted.updatedAt = nowIso();
          this.db.data[this.table].push(inserted);
          newRecords.push(inserted);
        }
        this.db.save();
        records = newRecords;
      } else if (this._pendingOp === 'update') {
        const payload = this._pendingPayload;
        let dbRecords = this.db.data[this.table];
        const updatedRecords = [];
        for (let i = 0; i < dbRecords.length; i++) {
          let row = dbRecords[i];
          let match = true;
          for (const filter of this.filters) {
            if (!filter(row)) {
              match = false;
              break;
            }
          }
          if (match) {
            dbRecords[i] = { ...row, ...payload, updatedAt: nowIso() };
            updatedRecords.push(dbRecords[i]);
          }
        }
        this.db.save();
        records = updatedRecords;
      } else if (this._pendingOp === 'delete') {
        let dbRecords = this.db.data[this.table];
        const keptRecords = [];
        const deletedRecords = [];
        for (const row of dbRecords) {
          let match = true;
          for (const filter of this.filters) {
            if (!filter(row)) {
              match = false;
              break;
            }
          }
          if (match) {
            deletedRecords.push(row);
          } else {
            keptRecords.push(row);
          }
        }
        this.db.data[this.table] = keptRecords;
        this.db.save();
        records = deletedRecords;
      } else if (this._pendingOp === 'upsert') {
        const recordOrRecords = this._pendingPayload;
        const options = this._pendingOptions || {};
        const inputRecords = Array.isArray(recordOrRecords) ? recordOrRecords : [recordOrRecords];
        const resultRecords = [];
        for (const r of inputRecords) {
          let existingIndex = -1;
          if (r.id) {
            existingIndex = this.db.data[this.table].findIndex(row => row.id === r.id);
          }
          if (existingIndex === -1 && options.onConflict) {
            const conflictKeys = options.onConflict.split(',').map(k => k.trim());
            existingIndex = this.db.data[this.table].findIndex(row => {
              return conflictKeys.every(key => row[key] === r[key]);
            });
          }
          if (existingIndex === -1 && this.table === 'WishlistProduct') {
            existingIndex = this.db.data[this.table].findIndex(row => row.wishlistId === r.wishlistId && row.productId === r.productId);
          }

          if (existingIndex !== -1) {
            const existing = this.db.data[this.table][existingIndex];
            const updated = { ...existing, ...r, updatedAt: nowIso() };
            this.db.data[this.table][existingIndex] = updated;
            resultRecords.push(updated);
          } else {
            const inserted = { ...r };
            if (!inserted.id) inserted.id = crypto.randomUUID();
            if (!inserted.createdAt) inserted.createdAt = nowIso();
            if (!inserted.updatedAt) inserted.updatedAt = nowIso();
            this.db.data[this.table].push(inserted);
            resultRecords.push(inserted);
          }
        }
        this.db.save();
        records = resultRecords;
      }
    } else {
      records = [...(this.db.data[this.table] || [])];
    }

    if (!skipFilterSortSlice) {
      for (const filter of this.filters) {
        records = records.filter(filter);
      }

      if (this.orderByField) {
        const f = this.orderByField;
        records.sort((a, b) => {
          const valA = a[f];
          const valB = b[f];
          if (valA < valB) return this.orderByAsc ? -1 : 1;
          if (valA > valB) return this.orderByAsc ? 1 : -1;
          return 0;
        });
      }
    }

    const totalCount = records.length;

    if (!skipFilterSortSlice) {
      if (this.rangeFrom !== undefined && this.rangeTo !== undefined) {
        records = records.slice(this.rangeFrom, this.rangeTo + 1);
      } else if (this.limitVal !== null) {
        records = records.slice(0, this.limitVal);
      }
    }

    let data = records.map(row => {
      let mapped = { ...row };
      if (this.selectFields && this.selectFields !== '*') {
        if (this.selectFields.includes('Vendor(')) {
          const vendor = this.db.data['Vendor']?.find(v => v.id === row.vendorId) || null;
          if (vendor) {
            mapped.Vendor = {
              id: vendor.id,
              storeName: vendor.storeName,
              slug: vendor.slug,
              logo: vendor.logo,
              whatsappNumber: vendor.whatsappNumber || '',
              approvalStatus: vendor.approvalStatus
            };
          } else {
            mapped.Vendor = null;
          }
        } else if (this.selectFields.includes('Vendor(*)')) {
          const vendor = this.db.data['Vendor']?.find(v => v.id === row.vendorId) || null;
          mapped.Vendor = vendor;
        }

        if (this.selectFields.includes('Category(') || this.selectFields.includes('Category(*)')) {
          const cat = this.db.data['Category']?.find(c => c.id === row.categoryId) || null;
          mapped.Category = cat;
        }
        if (this.selectFields.includes('Product(*)')) {
          const product = this.db.data['Product']?.find(p => p.id === row.productId) || null;
          mapped.Product = product;
        }
        if (this.selectFields.includes('User(') || this.selectFields.includes('User(*)')) {
          const user = this.db.data['User']?.find(u => u.id === row.userId) || null;
          mapped.User = user;
        }

        if (this.selectFields.includes('OrderSuborder')) {
          const subOrders = (this.db.data['OrderSuborder'] || [])
            .filter(sub => sub.orderId === row.id)
            .map(sub => {
              const lines = (this.db.data['OrderLineItem'] || []).filter(l => l.suborderId === sub.id);
              const vendor = (this.db.data['Vendor'] || []).find(v => v.id === sub.vendorId) || null;
              return {
                ...sub,
                OrderLineItem: lines,
                lines,
                vendor,
              };
            });
          mapped.OrderSuborder = subOrders;
          mapped.suborders = subOrders;
        }

        if (!this.selectFields.includes('(')) {
          const fields = this.selectFields.split(',').map(s => s.trim());
          if (fields.length > 0 && fields[0] !== '*') {
            const temp = {};
            for (const f of fields) {
              temp[f] = mapped[f];
            }
            mapped = temp;
          }
        }
      }
      return mapped;
    });

    const isPayloadSingle = this._pendingOp && (this._pendingOp === 'insert' || this._pendingOp === 'upsert') && !Array.isArray(this._pendingPayload);

    if (this.isSingle) {
      if (data.length === 0) {
        resolve({ data: null, error: { message: 'Row not found' }, count: totalCount });
      } else {
        resolve({ data: data[0], error: null, count: totalCount });
      }
    } else if (this.isMaybeSingle || isPayloadSingle) {
      resolve({ data: data[0] || null, error: null, count: totalCount });
    } else {
      resolve({ data: data, error: null, count: totalCount });
    }
  }
}

class MockSupabaseClient {
  from(tableName) {
    return new SupabaseQueryBuilder(tableName, mockDb);
  }

  async rpc(funcName, params) {
    if (funcName === 'finalize_order_payment') {
      const { p_order_id, p_coupon_id, p_user_id, p_provider } = params;
      
      const order = mockDb.data['Order']?.find(o => o.id === p_order_id);
      if (!order) return { error: new Error('Order not found') };
      
      if (order.status !== 'paid') {
        const suborders = mockDb.data['OrderSuborder']?.filter(so => so.orderId === p_order_id) || [];
        for (const sub of suborders) {
          const lineItems = mockDb.data['OrderLineItem']?.filter(li => li.suborderId === sub.id) || [];
          for (const line of lineItems) {
            const prod = mockDb.data['Product']?.find(p => p.id === line.productId);
            if (prod) {
              prod.stock = Math.max(0, prod.stock - line.quantity);
            }
          }
        }
        
        if (p_coupon_id) {
          const coupon = mockDb.data['Coupon']?.find(c => c.id === p_coupon_id);
          if (coupon) {
            coupon.usesCount = (coupon.usesCount || 0) + 1;
          }
        }
        
        order.status = 'paid';
        order.paymentProvider = p_provider || 'stripe';
        order.updatedAt = nowIso();
        
        const cart = mockDb.data['Cart']?.find(c => c.userId === p_user_id);
        if (cart) {
          mockDb.data['CartItem'] = mockDb.data['CartItem']?.filter(ci => ci.cartId !== cart.id) || [];
        }
        
        mockDb.data['Notification'] = mockDb.data['Notification'] || [];
        mockDb.data['Notification'].push({
          id: crypto.randomUUID(),
          userId: p_user_id,
          title: 'Order placed',
          body: `Order ${order.orderNumber} confirmed.`,
          type: 'order',
          read: false,
          meta: { orderId: p_order_id },
          createdAt: nowIso(),
          updatedAt: nowIso()
        });
        
        const vendorIds = [...new Set(suborders.map(so => so.vendorId))];
        for (const vId of vendorIds) {
          const vendor = mockDb.data['Vendor']?.find(v => v.id === vId);
          if (vendor) {
            mockDb.data['Notification'].push({
              id: crypto.randomUUID(),
              userId: vendor.userId,
              title: 'New order',
              body: `Order ${order.orderNumber} includes your products.`,
              type: 'order',
              read: false,
              meta: { orderId: p_order_id },
              createdAt: nowIso(),
              updatedAt: nowIso()
            });
          }
        }
        mockDb.save();
      }
      return { error: null };
    }
    return { error: new Error(`Unknown RPC ${funcName}`) };
  }
}

export function flushMockDb() {
  if (mockDb) {
    mockDb.save();
  }
}

process.on("exit", () => {
  if (mockDb) mockDb.save();
});

process.on("SIGINT", () => {
  if (mockDb) mockDb.save();
  process.exit(0);
});

process.on("SIGTERM", () => {
  if (mockDb) mockDb.save();
  process.exit(0);
});

export function getMockSupabase() {
  return new MockSupabaseClient();
}
