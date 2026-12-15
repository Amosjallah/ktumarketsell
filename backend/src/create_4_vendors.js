import fs from 'fs';
import bcrypt from 'bcryptjs';

const dbPath = '../mock-db.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

const ts = new Date().toISOString();
const hash = (pwd) => bcrypt.hashSync(pwd, 10);

// Vendor 1: Luxe Goods Co. (Existing)
const existingVendor = db.Vendor.find(v => v.storeName === 'Luxe Goods Co.');
const vendor1Id = existingVendor ? existingVendor.id : db.Vendor[0].id;

// New Vendor 2: Koforidua Fashion Hub
const u2Id = 'v-user-fashion-002';
const v2Id = 'v-store-fashion-002';

// New Vendor 3: KTU Scholar Store & Stationery
const u3Id = 'v-user-scholar-003';
const v3Id = 'v-store-scholar-003';

// New Vendor 4: Hostel Bites & Campus Dining
const u4Id = 'v-user-food-004';
const v4Id = 'v-store-food-004';

// New Vendor 5: Dorm Living & Campus Gear
const u5Id = 'v-user-dorm-005';
const v5Id = 'v-store-dorm-005';

// 1. Add User Accounts if not present
const newUsers = [
  {
    id: u2Id,
    name: 'Koforidua Fashion Hub',
    email: 'fashion@ktu-emarket.local',
    password: hash('Vendor123!'),
    role: 'vendor',
    avatar: '',
    phone: '+233 24 111 2222',
    country: 'Ghana',
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: u3Id,
    name: 'KTU Scholar Store',
    email: 'scholar@ktu-emarket.local',
    password: hash('Vendor123!'),
    role: 'vendor',
    avatar: '',
    phone: '+233 24 333 4444',
    country: 'Ghana',
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: u4Id,
    name: 'Hostel Bites & Dining',
    email: 'food@ktu-emarket.local',
    password: hash('Vendor123!'),
    role: 'vendor',
    avatar: '',
    phone: '+233 24 555 6666',
    country: 'Ghana',
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: u5Id,
    name: 'Dorm Living & Campus Gear',
    email: 'dorm@ktu-emarket.local',
    password: hash('Vendor123!'),
    role: 'vendor',
    avatar: '',
    phone: '+233 24 777 8888',
    country: 'Ghana',
    createdAt: ts,
    updatedAt: ts,
  }
];

newUsers.forEach(u => {
  if (!db.User.some(x => x.email === u.email)) {
    db.User.push(u);
  }
});

// 2. Add Vendor Store records if not present
const newVendors = [
  {
    id: v2Id,
    userId: u2Id,
    storeName: 'Koforidua Fashion Hub',
    slug: 'koforidua-fashion-hub',
    description: 'Authentic Ghanaian apparel, streetwear hoodies, and campus fan style fashion.',
    logo: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=400&q=80',
    banner: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    approvalStatus: 'approved',
    rejectionReason: '',
    approvedAt: ts,
    commissionOverridePercent: null,
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: v3Id,
    userId: u3Id,
    storeName: 'KTU Scholar Store & Stationery',
    slug: 'ktu-scholar-store',
    description: 'Textbooks, engineering calculators, journals, and campus academic essentials.',
    logo: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80',
    banner: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80',
    approvalStatus: 'approved',
    rejectionReason: '',
    approvedAt: ts,
    commissionOverridePercent: null,
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: v4Id,
    userId: u4Id,
    storeName: 'Hostel Bites & Campus Dining',
    slug: 'hostel-bites-dining',
    description: 'Freshly made spicy Ghanaian Jollof rice, grilled chicken, and artisanal sweet pastries.',
    logo: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=400&q=80',
    banner: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
    approvalStatus: 'approved',
    rejectionReason: '',
    approvedAt: ts,
    commissionOverridePercent: null,
    createdAt: ts,
    updatedAt: ts,
  },
  {
    id: v5Id,
    userId: u5Id,
    storeName: 'Dorm Living & Campus Gear',
    slug: 'dorm-living-campus-gear',
    description: 'Hostel room furniture, ambient lighting, study desks, and fitness workout gear.',
    logo: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=400&q=80',
    banner: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    approvalStatus: 'approved',
    rejectionReason: '',
    approvedAt: ts,
    commissionOverridePercent: null,
    createdAt: ts,
    updatedAt: ts,
  }
];

newVendors.forEach(v => {
  if (!db.Vendor.some(x => x.id === v.id || x.storeName === v.storeName)) {
    db.Vendor.push(v);
  }
});

// 3. Distribute Products across the 5 Vendor Stores
db.Product.forEach((p) => {
  const title = p.title.toLowerCase();
  if (title.includes('jersey') || title.includes('hoodie') || title.includes('shea butter')) {
    p.vendorId = v2Id;
  } else if (title.includes('mathematics') || title.includes('calculator') || title.includes('notebook')) {
    p.vendorId = v3Id;
  } else if (title.includes('jollof') || title.includes('doughnuts') || title.includes('laundry')) {
    p.vendorId = v4Id;
  } else if (title.includes('lamp') || title.includes('desk') || title.includes('dumbbells')) {
    p.vendorId = v5Id;
  } else {
    // Electronics & Wearables stay with Luxe Goods Co.
    p.vendorId = vendor1Id;
  }
});

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
console.log('Successfully created 4 new vendors and distributed all products across 5 stores!');
