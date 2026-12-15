// Adds 100 products to mock-db.json (mock database used because USE_MOCK_DB=true).
// Standalone: uses only Node built-ins, so it runs without `npm install`.
// Usage: node backend/scripts/add-100-products.mjs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.resolve(__dirname, '../../mock-db.json');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// ---------- Image pools (all local files that ship with the frontend) ----------
const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`;
const POOLS = {
  electronics: [
    '/images/products/headphones_silver.png', '/images/products/headphones_navy.png',
    '/images/products/headphones_white.png', '/images/products/headphones_feature1.png',
    '/images/products/premium_headphones.png', '/images/products/keyboard_black.png',
    '/images/products/mechanical_keyboard.png', '/images/products/keyboard_feature1.png',
    '/images/products/laptop_grey.png', '/images/products/laptop_feature1.png',
    '/images/products/premium_laptop.png', '/images/products/watch_feature1.png',
    '/images/products/watch_rosegold.png', '/images/products/premium_watch.png',
    '/images/products/drone_camera.png', '/images/products/drone_white.png',
    '/images/products/drone_feature1.png', '/images/products/electronics_1.png',
    '/images/products/electronics_2.png',
  ],
  fashion: [
    '/images/products/leather_tote_bag.png', '/images/products/tote_black.png',
    '/images/products/tote_feature1.png', '/images/products/fashion_1.png',
    '/images/products/fashion_2.png', '/images/products/mens_shirt_main.png',
    '/images/products/mens_chinos_main.png', '/images/products/mens_jacket_main.png',
    '/images/products/mens_joggers_main.png', '/images/products/mens_parka_main.png',
    '/images/products/mens_suit_main.png', '/images/products/mens_tshirt_main.png',
    '/images/products/womens_blazer_main.png', '/images/products/womens_blouse_main.png',
    '/images/products/womens_jeans_main.png', '/images/products/womens_leggings_main.png',
    '/images/products/womens_pajama_main.png', '/images/products/womens_tank_main.png',
    '/images/products/womens_tshirt_main.png', '/images/products/sneakers_black_gold_1781942957986.png',
    '/images/products/sneakers_white_red_1781942966692.png', '/images/products/ghana_jersey.png',
    '/images/products/ankara_skirt_1781943677983.png', '/images/products/batakari_1781943721627.png',
    '/images/products/beaded_necklace_1781943657144.png',
  ],
  home: [
    '/images/products/home_1.png', '/images/products/home_2.png',
    '/images/products/lamp_warm.png', '/images/products/lamp_daylight.png',
    '/images/products/lamp_sunset.png', '/images/products/desk_lamp.png',
    '/images/products/desk_lamp_black.png', '/images/products/desk_lamp_feature1.png',
    '/images/products/chair_feature1.png', '/images/products/chair_grey.png',
    '/images/products/office_chair.png', '/images/products/center_table_1781943713080.png',
    '/images/products/clay_vase_1781943685864.png', '/images/products/bamboo_rack_1781942977509.png',
  ],
  textbooks: [
    '/images/products/calculator_fx991ex_1781943668022.png',
    U('1497633762265-9d179a990aa6'), U('1544716278-ca5e3f4abd8c'),
    '/images/products/stationery_1.png',
  ],
  food: [
    '/images/products/ghanaian_jollof_chicken_combo_1.jpg', '/images/products/ghanaian_jollof_chicken_combo_2.jpg',
    '/uploads/doughnuts_box.png', '/uploads/doughnuts_deluxe.png',
    '/images/products/grocery_coffee_main.png', '/images/products/grocery_honey_main.png',
    '/images/products/grocery_olive_oil_main.png', '/images/products/grocery_salt_main.png',
    '/images/products/grocery_vinegar_main.png',
  ],
  campus: [
    U('1522202176988-66273c2fd55f'), U('1517677208171-0bc6725a3e60'),
    U('1545173168-9f1947eebb7f'), '/images/products/stationery_2.png',
  ],
  sports: [
    '/images/products/yoga_mat.png', '/images/products/yoga_mat_green.png',
    '/images/products/yoga_mat_feature1.png', U('1517838277536-f5f99be501cd'),
    U('1584735935682-2f2b69dff9d2'), U('1534438327276-14e5300c3a48'),
  ],
  beauty: [
    '/images/products/luxury_perfume.png', '/images/products/perfume_pink.png',
    '/images/products/perfume_feature1.png', '/images/products/shea_vanilla.png',
    '/images/products/shea_lavender.png', '/images/products/beauty_1.png',
    '/images/products/beauty_2.png', '/images/products/turmeric_scrub_1781943703125.png',
  ],
  stationery: [
    '/images/products/stationery_1.png', '/images/products/stationery_2.png',
    '/categories/stationery.png', U('1517842645767-c639042777db'),
    '/images/products/calculator_fx991ex_1781943668022.png',
  ],
  phones: [
    '/images/products/samsung_a54_graphite_1781942916459.png', '/images/products/samsung_a54_lime_1781942937941.png',
    '/images/products/samsung_a54_violet_1781942947587.png', '/images/products/electronics_1.png',
    '/images/products/electronics_2.png', '/images/products/tech_variant_1.png',
    '/images/products/tech_variant_2.png', '/images/products/tech_variant_3.png',
    '/images/products/tech_variant_4.png', '/images/products/tech_variant_5.png',
  ],
  furniture: [
    '/images/products/bamboo_rack_1781942977509.png', '/images/products/center_table_1781943713080.png',
    '/images/products/home_1.png', '/images/products/home_2.png',
    '/images/products/chair_grey.png', '/images/products/chair_feature1.png',
    '/images/products/clay_vase_1781943685864.png',
  ],
};

const IMG = {};
for (const [k, arr] of Object.entries(POOLS)) {
  IMG[k] = (...idx) => idx.map((n) => arr[n % arr.length]);
}

const CAT_SLUG = {
  electronics: 'electronics',
  fashion: 'fashion',
  home: 'home-living',
  textbooks: 'textbooks-study-materials',
  food: 'food-snacks',
  campus: 'campus-services',
  sports: 'sports-fitness',
  beauty: 'beauty-personal-care',
  stationery: 'stationery-supplies',
  phones: 'phones-accessories',
  furniture: 'furniture-dorm-essentials',
};

// ---------- 100 product specs ----------
// c = image pool / category key, p = price, cmp = compareAtPrice, img = images, v = variant groups
const SPECS = [
  // Electronics (12)
  { t: 'Wireless Over-Ear Headphones, Active Noise Cancelling, 40H Battery, Matte Black', c: 'electronics', p: 199.99, cmp: 259.99, img: IMG.electronics(4, 0, 1, 3), v: [['Colour', ['Matte Black', 'Silver White', 'Midnight Navy']], ['Warranty', ['1 Year', '2 Year Accidental']]] },
  { t: 'True Wireless Earbuds with LED Charging Case, Bluetooth 5.3, IPX7 Waterproof', c: 'electronics', p: 135, cmp: 175, img: IMG.electronics(2, 17, 18), v: [['Colour', ['Pearl White', 'Obsidian Black', 'Neon Pink']]] },
  { t: '65W GaN USB-C Fast Charger, Dual Port, For Laptops and Phones', c: 'electronics', p: 95, cmp: 130, img: IMG.electronics(18, 17), v: [] },
  { t: '10000mAh Slim Power Bank, Dual USB-A and USB-C PD, Fast Charge', c: 'electronics', p: 85, cmp: 120, img: IMG.electronics(17, 18), v: [['Capacity', ['10000mAh', '20000mAh']]] },
  { t: 'Mechanical Gaming Keyboard, RGB Backlit, Hot-Swappable Switches', c: 'electronics', p: 189, cmp: 249, img: IMG.electronics(6, 5, 7), v: [['Switch', ['Linear Quiet', 'Tactile Clicky']], ['Layout', ['75%', 'Full Size']]] },
  { t: 'Ultra-Thin 15.6 Inch Laptop, 16GB RAM, 1TB SSD, Backlit Keyboard', c: 'electronics', p: 1299, cmp: 1599, img: IMG.electronics(10, 8, 9), v: [['Storage', ['512GB SSD', '1TB SSD', '2TB SSD']], ['RAM', ['16GB', '32GB']]] },
  { t: '4K Camera Drone with 3-Axis Gimbal and 30-Minute Flight Time', c: 'electronics', p: 899, cmp: 1199, img: IMG.electronics(14, 15, 16), v: [['Bundle', ['Standard', 'Fly More Combo']]] },
  { t: 'Smart Fitness Tracker Watch, Heart Rate and Sleep Monitor, Waterproof', c: 'electronics', p: 140, cmp: 180, img: IMG.electronics(11, 12, 13), v: [['Strap', ['Silicone Black', 'Steel Mesh Silver', 'Leather Brown']]] },
  { t: 'Bluetooth Soundbar, 120W Deep Bass, Wall-Mountable Home Theatre', c: 'electronics', p: 320, cmp: 420, img: IMG.electronics(17, 4), v: [] },
  { t: '1080p Webcam with Dual Microphone and Auto Light Correction', c: 'electronics', p: 75, cmp: 99, img: IMG.electronics(18, 9), v: [] },
  { t: 'USB-C Docking Station, 9-in-1 HDMI 4K, Card Reader and Ethernet', c: 'electronics', p: 165, cmp: 220, img: IMG.electronics(9, 8), v: [] },
  { t: 'Portable Bluetooth Speaker, 360 Sound, IPX7 Waterproof, 24H Playtime', c: 'electronics', p: 110, cmp: 150, img: IMG.electronics(17, 4, 3), v: [['Colour', ['Charcoal', 'Ocean Blue']]] },

  // Fashion (15)
  { t: 'Men Classic Oxford Cotton Shirt, Slim Fit, Long Sleeve', c: 'fashion', p: 120, cmp: 160, img: IMG.fashion(5, 3), v: [['Size', ['S', 'M', 'L', 'XL']], ['Colour', ['White', 'Sky Blue']]] },
  { t: 'Men Slim-Fit Stretch Chinos, Business Casual, Navy', c: 'fashion', p: 145, cmp: 190, img: IMG.fashion(6, 4), v: [['Size', ['30', '32', '34', '36']]] },
  { t: 'Men Water-Resistant Bomber Jacket with Zip Pockets', c: 'fashion', p: 260, cmp: 340, img: IMG.fashion(7, 9), v: [['Size', ['M', 'L', 'XL']]] },
  { t: 'Men Two-Piece Slim Fit Business Suit, Wool Blend', c: 'fashion', p: 480, cmp: 650, img: IMG.fashion(10, 3), v: [['Size', ['M', 'L', 'XL']], ['Colour', ['Charcoal', 'Navy']]] },
  { t: 'Men Premium Cotton Graphic T-Shirt, Crew Neck', c: 'fashion', p: 75, cmp: 100, img: IMG.fashion(11, 3), v: [['Size', ['S', 'M', 'L', 'XL']]] },
  { t: 'Men Fleece Joggers, Tapered Fit with Elastic Cuffs', c: 'fashion', p: 110, cmp: 145, img: IMG.fashion(8, 4), v: [['Size', ['S', 'M', 'L', 'XL']]] },
  { t: 'Women Tailored Single-Breasted Blazer, Office Wear', c: 'fashion', p: 220, cmp: 300, img: IMG.fashion(12, 3), v: [['Size', ['S', 'M', 'L']], ['Colour', ['Black', 'Navy']]] },
  { t: 'Women Silk-Blend Blouse, Long Sleeve, Elegant Drape', c: 'fashion', p: 130, cmp: 175, img: IMG.fashion(13, 4), v: [['Size', ['S', 'M', 'L']]] },
  { t: 'Women High-Waist Skinny Jeans, Stretch Denim', c: 'fashion', p: 150, cmp: 200, img: IMG.fashion(14, 3), v: [['Size', ['26', '28', '30', '32']]] },
  { t: 'Women Seamless Yoga Leggings, Squat-Proof, High Rise', c: 'fashion', p: 95, cmp: 130, img: IMG.fashion(15, 4), v: [['Size', ['S', 'M', 'L']], ['Colour', ['Black', 'Olive']]] },
  { t: 'Unisex Heavyweight Fleece Streetwear Hoodie', c: 'fashion', p: 130, cmp: 175, img: IMG.fashion(3, 4), v: [['Size', ['M', 'L', 'XL']], ['Colour', ['Oatmeal', 'Charcoal', 'Forest Green']]] },
  { t: 'Women Satin Pyjama Set, Long Sleeve, Comfort Fit', c: 'fashion', p: 105, cmp: 140, img: IMG.fashion(16, 3), v: [['Size', ['S', 'M', 'L']]] },
  { t: 'Luxury Genuine Leather Tote Handbag, Camel Brown, Gold Hardware', c: 'fashion', p: 450, cmp: 600, img: IMG.fashion(0, 1, 2), v: [['Colour', ['Camel Brown', 'Midnight Black']]] },
  { t: 'Unisex Designer Sneakers, Cushioned Sole, White and Red', c: 'fashion', p: 240, cmp: 320, img: IMG.fashion(20, 19), v: [['Size', ['40', '41', '42', '43', '44']]] },
  { t: 'African Print Ankara Wrap Skirt, Handmade Wax Cotton', c: 'fashion', p: 160, cmp: 210, img: IMG.fashion(22, 23, 24), v: [['Size', ['S', 'M', 'L', 'XL']]] },

  // Home & Living (10)
  { t: 'Nordic Ceramic Table Lamp, Warm Dimmable Ambient Light', c: 'home', p: 65, cmp: 90, img: IMG.home(2, 3, 4), v: [['Light Mode', ['Warm Ambient', 'Cool Daylight', 'Sunset RGB']]] },
  { t: 'Minimalist LED Desk Lamp with Touch Dimming and Adjustable Arm', c: 'home', p: 125, cmp: 165, img: IMG.home(5, 6, 7), v: [['Finish', ['Brushed Brass', 'Matte Black']]] },
  { t: 'Ergonomic Mesh Office Chair with Adjustable Lumbar and Armrests', c: 'home', p: 349, cmp: 499, img: IMG.home(10, 8, 9), v: [['Colour', ['Black', 'Grey']], ['Add-on', ['None', 'Headrest']]] },
  { t: 'Handcrafted Clay Vase, Terracotta Finish, Living Room Decor', c: 'home', p: 85, cmp: 120, img: IMG.home(12, 0), v: [] },
  { t: 'Modern Round Centre Table, Solid Wood, Walnut Finish', c: 'home', p: 420, cmp: 560, img: IMG.home(11, 1), v: [['Finish', ['Natural Wood', 'Dark Walnut']]] },
  { t: 'Non-Slip Eco-Friendly Yoga Mat, 6mm, Deep Ocean Blue', c: 'home', p: 75, cmp: 110, img: IMG.home(0, 1), v: [['Colour', ['Ocean Blue', 'Forest Green']], ['Thickness', ['6mm', '8mm']]] },
  { t: 'Ceramic Dinner Plate Set, 12-Piece, Microwave Safe', c: 'home', p: 180, cmp: 240, img: IMG.home(12, 0), v: [] },
  { t: 'Stainless Steel 2L Electric Kettle with Auto Shut-Off', c: 'home', p: 130, cmp: 175, img: IMG.home(1, 0), v: [] },
  { t: 'Woven Storage Basket Set, 3 Pieces, Natural Fibre', c: 'home', p: 95, cmp: 130, img: IMG.home(13, 1), v: [] },
  { t: 'Blackout Window Curtains, Thermal Insulated, Pair', c: 'home', p: 145, cmp: 195, img: IMG.home(0, 1), v: [['Size', ['1.4m x 2.4m', '2.0m x 2.4m']], ['Colour', ['Charcoal', 'Beige']]] },

  // Textbooks & Study Materials (8)
  { t: 'Tertiary Engineering Mathematics Volume 2, Calculus and Linear Algebra', c: 'textbooks', p: 75, cmp: 95, img: IMG.textbooks(1, 2), v: [['Format', ['Paperback', 'Hardcover']]] },
  { t: 'Casio FX-991EX ClassWiz Scientific Calculator, 552 Functions', c: 'textbooks', p: 160, cmp: 190, img: IMG.textbooks(0, 1), v: [['Package', ['Calculator Only', 'With Hard Case']]] },
  { t: 'Introduction to Financial Accounting, University Edition', c: 'textbooks', p: 90, cmp: 120, img: IMG.textbooks(1, 2), v: [] },
  { t: 'Principles of Microeconomics Textbook, 3rd Edition', c: 'textbooks', p: 85, cmp: 110, img: IMG.textbooks(2, 1), v: [] },
  { t: 'Organic Chemistry Fundamentals Study Guide', c: 'textbooks', p: 95, cmp: 130, img: IMG.textbooks(1, 3), v: [] },
  { t: 'Fluid Mechanics Solved Past Questions and Answers', c: 'textbooks', p: 60, cmp: 80, img: IMG.textbooks(2, 3), v: [] },
  { t: 'Programming with Python, Practical Campus Guide', c: 'textbooks', p: 110, cmp: 145, img: IMG.textbooks(1, 2), v: [] },
  { t: 'Human Anatomy and Physiology Revision Notes', c: 'textbooks', p: 70, cmp: 95, img: IMG.textbooks(2, 1), v: [] },

  // Food & Snacks (8)
  { t: 'Fresh Ghanaian Jollof Rice with Grilled Chicken and Plantain', c: 'food', p: 35, cmp: 45, img: IMG.food(0, 1), v: [['Portion', ['Regular Plate', 'Jumbo Party Pack']]] },
  { t: 'Assorted Gourmet Doughnuts Box, 6-Pack', c: 'food', p: 40, cmp: 50, img: IMG.food(2, 3), v: [['Flavour', ['Classic Glazed', 'Triple Chocolate Deluxe']]] },
  { t: 'Waakye Special with Egg, Wele and Shito', c: 'food', p: 30, cmp: 40, img: IMG.food(0, 1), v: [] },
  { t: 'Fried Rice with Chicken and Salad Combo', c: 'food', p: 38, cmp: 48, img: IMG.food(1, 0), v: [] },
  { t: 'Ghanaian Meat Pie Pack of 5, Freshly Baked', c: 'food', p: 25, cmp: 35, img: IMG.food(2, 3), v: [] },
  { t: 'Premium Dark Roast Coffee Beans, 500g', c: 'food', p: 85, cmp: 110, img: IMG.food(4, 6), v: [['Grind', ['Whole Bean', 'Ground']]] },
  { t: 'Pure Natural Clover Honey, 1 Litre Jar', c: 'food', p: 70, cmp: 90, img: IMG.food(5, 7), v: [] },
  { t: 'Ekumfi Fresh Pineapple Juice, Pack of 6', c: 'food', p: 45, cmp: 60, img: IMG.food(8, 6), v: [] },

  // Campus Services (6)
  { t: 'Express Student Laundry and Ironing, 10KG Load', c: 'campus', p: 50, cmp: 65, img: IMG.campus(0, 1), v: [['Tier', ['Standard Wash and Fold', 'Express Dry Clean and Iron']]] },
  { t: 'A4 Assignment Printing and Binding, Per 50 Pages', c: 'campus', p: 20, cmp: 25, img: IMG.campus(3, 0), v: [['Binding', ['Spiral', 'Comb', 'Stapled']]] },
  { t: 'One-on-One Calculus Tutoring Session, 2 Hours', c: 'campus', p: 120, cmp: 150, img: IMG.campus(0, 2), v: [] },
  { t: 'CV Writing and LinkedIn Profile Optimisation Service', c: 'campus', p: 100, cmp: 140, img: IMG.campus(0, 3), v: [] },
  { t: 'Hostel Room Deep Cleaning Service, Single Session', c: 'campus', p: 90, cmp: 120, img: IMG.campus(1, 2), v: [] },
  { t: 'Project Typing and Formatting Service, Per Chapter', c: 'campus', p: 60, cmp: 80, img: IMG.campus(3, 0), v: [] },

  // Sports & Fitness (8)
  { t: 'Adjustable Dumbbell Set with Barbell Connector, 20KG', c: 'sports', p: 260, cmp: 340, img: IMG.sports(4, 5), v: [['Weight', ['15KG Set', '20KG Set plus Bar']]] },
  { t: 'Resistance Band Set, 5 Levels, Home Workout Kit', c: 'sports', p: 85, cmp: 115, img: IMG.sports(3, 4), v: [] },
  { t: 'Professional Football, Size 5, Match Quality', c: 'sports', p: 95, cmp: 130, img: IMG.sports(3, 5), v: [] },
  { t: 'Insulated Stainless Steel Sports Water Bottle, 1L', c: 'sports', p: 65, cmp: 90, img: IMG.sports(0, 3), v: [['Colour', ['Matte Black', 'Steel', 'Teal']]] },
  { t: 'Speed Skipping Rope with Ball Bearings', c: 'sports', p: 45, cmp: 60, img: IMG.sports(3, 0), v: [] },
  { t: 'Compression Sports Leggings, Moisture Wicking', c: 'sports', p: 110, cmp: 150, img: IMG.sports(0, 1), v: [['Size', ['S', 'M', 'L', 'XL']]] },
  { t: 'Adjustable Ankle Weights Set, 2 x 2.5KG', c: 'sports', p: 90, cmp: 120, img: IMG.sports(4, 5), v: [] },
  { t: 'Padded Boxing Gloves, 12oz, Training Grade', c: 'sports', p: 175, cmp: 230, img: IMG.sports(5, 3), v: [['Size', ['10oz', '12oz', '14oz']]] },

  // Beauty & Personal Care (8)
  { t: 'Pure Organic Unrefined Ghanaian Shea Butter, 500g', c: 'beauty', p: 45, cmp: 60, img: IMG.beauty(3, 4), v: [['Blend', ['Unscented Raw', 'Vanilla', 'Lavender']]] },
  { t: 'Luxury Amber Perfume, Gold Cap Glass Bottle, 100ml', c: 'beauty', p: 185, cmp: 220, img: IMG.beauty(0, 1, 2), v: [['Size', ['50ml', '100ml']], ['Engraving', ['None', 'Custom Initials']]] },
  { t: 'Turmeric and Honey Body Scrub, 250g', c: 'beauty', p: 55, cmp: 75, img: IMG.beauty(7, 5), v: [] },
  { t: 'Vitamin C Brightening Face Serum, 30ml', c: 'beauty', p: 95, cmp: 130, img: IMG.beauty(5, 6), v: [] },
  { t: 'Aloe Vera Gentle Cleansing Face Wash, 150ml', c: 'beauty', p: 45, cmp: 62, img: IMG.beauty(6, 5), v: [] },
  { t: 'Argan Oil Hair Growth Treatment, 200ml', c: 'beauty', p: 85, cmp: 115, img: IMG.beauty(5, 7), v: [] },
  { t: 'Natural Black Soap Bar Set, Pack of 4', c: 'beauty', p: 40, cmp: 55, img: IMG.beauty(6, 3), v: [] },
  { t: 'Luxury Skincare Gift Set, 5-Piece', c: 'beauty', p: 260, cmp: 350, img: IMG.beauty(2, 0, 5), v: [['Set', ['Classic', 'Deluxe']]] },

  // Stationery & Supplies (8)
  { t: 'A4 Spiral Notebook Set, 5 Pack, 200 Pages Each', c: 'stationery', p: 60, cmp: 80, img: IMG.stationery(0, 3), v: [] },
  { t: 'Gel Pen Set, 10 Colours, Smooth Writing', c: 'stationery', p: 35, cmp: 48, img: IMG.stationery(1, 2), v: [] },
  { t: 'Scientific Calculator Protective Hard Case', c: 'stationery', p: 45, cmp: 60, img: IMG.stationery(4, 0), v: [] },
  { t: 'Highlighter Marker Pack, 6 Assorted Colours', c: 'stationery', p: 30, cmp: 42, img: IMG.stationery(1, 0), v: [] },
  { t: 'A4 Document File Organiser with Dividers', c: 'stationery', p: 45, cmp: 60, img: IMG.stationery(2, 1), v: [] },
  { t: 'Professional Sketching Pencil and Charcoal Set, 24 Piece', c: 'stationery', p: 85, cmp: 115, img: IMG.stationery(2, 3), v: [] },
  { t: 'Sticky Notes and Index Tabs Bundle', c: 'stationery', p: 28, cmp: 38, img: IMG.stationery(1, 2), v: [] },
  { t: 'Desk Organiser with Pen Holder and Drawers', c: 'stationery', p: 75, cmp: 100, img: IMG.stationery(2, 0), v: [] },

  // Phones & Accessories (9)
  { t: 'Samsung Galaxy A54 5G, 128GB, Graphite', c: 'phones', p: 2450, cmp: 2900, img: IMG.phones(0, 3, 5), v: [['Storage', ['128GB', '256GB']], ['Colour', ['Graphite', 'Lime', 'Violet']]] },
  { t: 'Samsung Galaxy A54 5G, 256GB, Violet', c: 'phones', p: 2750, cmp: 3200, img: IMG.phones(2, 1, 6), v: [['Colour', ['Violet', 'Graphite']]] },
  { t: 'Tempered Glass Screen Protector, Pack of 3', c: 'phones', p: 40, cmp: 55, img: IMG.phones(3, 4), v: [] },
  { t: 'Rugged Shockproof Phone Case, Drop Tested', c: 'phones', p: 65, cmp: 90, img: IMG.phones(7, 8), v: [['Colour', ['Black', 'Clear', 'Navy']]] },
  { t: 'USB-C to Lightning Fast Charging Cable, 2m', c: 'phones', p: 45, cmp: 62, img: IMG.phones(9, 3), v: [['Length', ['1m', '2m']]] },
  { t: 'Wireless Magnetic Car Phone Mount', c: 'phones', p: 75, cmp: 100, img: IMG.phones(5, 7), v: [] },
  { t: 'Phone Ring Holder and Stand, Aluminium', c: 'phones', p: 30, cmp: 42, img: IMG.phones(8, 6), v: [['Colour', ['Black', 'Silver', 'Rose Gold']]] },
  { t: 'Bluetooth 5.3 In-Ear Headphones with Microphone', c: 'phones', p: 110, cmp: 150, img: IMG.phones(4, 3), v: [] },
  { t: '65W Multi-Port USB-C Wall Charger, 3 Ports', c: 'phones', p: 130, cmp: 175, img: IMG.phones(3, 9), v: [] },

  // Furniture & Dorm Essentials (8)
  { t: 'Portable Folding Wooden Lap Desk with Tablet Holder', c: 'furniture', p: 120, cmp: 160, img: IMG.furniture(2, 3), v: [['Finish', ['Natural Bamboo', 'Dark Walnut']]] },
  { t: 'Bamboo 4-Tier Shoe Rack, Space Saving', c: 'furniture', p: 150, cmp: 200, img: IMG.furniture(0, 2), v: [] },
  { t: 'Mini Fridge 45L, Energy Efficient, Dorm Size', c: 'furniture', p: 950, cmp: 1200, img: IMG.furniture(2, 3), v: [['Capacity', ['45L', '60L']]] },
  { t: 'Single Bed Foam Mattress, Medium Firm, 4 Inch', c: 'furniture', p: 480, cmp: 620, img: IMG.furniture(3, 2), v: [['Size', ['Single', 'Double']]] },
  { t: '3-Speed Pedestal Standing Fan, 16 Inch', c: 'furniture', p: 320, cmp: 420, img: IMG.furniture(2, 3), v: [] },
  { t: 'Collapsible Wardrobe with Shelves, Fabric', c: 'furniture', p: 260, cmp: 340, img: IMG.furniture(0, 3), v: [] },
  { t: 'Bedside Nightstand with Drawer, Compact', c: 'furniture', p: 210, cmp: 280, img: IMG.furniture(1, 4), v: [] },
  { t: 'Under-Bed Storage Box Set, 2 Pieces, Wheeled', c: 'furniture', p: 150, cmp: 200, img: IMG.furniture(0, 6), v: [] },
];

// ---------- Apply ----------
if (SPECS.length !== 100) {
  throw new Error(`Expected exactly 100 product specs, got ${SPECS.length}`);
}

if (!fs.existsSync(DB_FILE)) throw new Error(`mock-db.json not found at ${DB_FILE}`);
const rawBefore = fs.readFileSync(DB_FILE, 'utf8');
const db = JSON.parse(rawBefore);

// Preserve the pre-change state as a backup (the app restores from .bak if the primary file is corrupt).
fs.writeFileSync(`${DB_FILE}.bak`, rawBefore, 'utf8');

const approvedVendors = (db.Vendor || []).filter((v) => v.approvalStatus === 'approved');
if (!approvedVendors.length) throw new Error('No approved vendors found — products would not be visible.');

const catIdBySlug = {};
for (const c of db.Category || []) catIdBySlug[c.slug] = c.id;

const missingCats = new Set();
for (const s of SPECS) {
  const slug = CAT_SLUG[s.c];
  if (!catIdBySlug[slug]) missingCats.add(slug);
}
if (missingCats.size) throw new Error(`Missing categories: ${[...missingCats].join(', ')}`);

db.Product = Array.isArray(db.Product) ? db.Product : [];
const before = db.Product.length;
const TAKEN = new Set([
  ...db.Product.map((p) => p.slug),
  ...db.Product.map((p) => (p.title || '').toLowerCase()),
]);

const ts = new Date().toISOString();
const DESCRIPTIONS = {
  electronics: 'Genuine electronics with warranty and fast campus delivery.',
  fashion: 'Premium quality apparel with a comfortable modern fit.',
  home: 'Stylish home and living essential for everyday comfort.',
  textbooks: 'Course-relevant study material to help you ace your exams.',
  food: 'Freshly prepared and ready for quick campus delivery.',
  campus: 'Reliable student service delivered right to your hostel.',
  sports: 'Durable fitness gear built for daily training.',
  beauty: 'Gentle, effective personal care made with quality ingredients.',
  stationery: 'Everyday stationery essential for students and professionals.',
  phones: 'Original device with full accessories and warranty.',
  furniture: 'Practical dorm and home furniture that saves space.',
};

let added = 0;
for (let i = 0; i < SPECS.length; i++) {
  const s = SPECS[i];
  const id = crypto.randomUUID();
  let slug = `${slugify(s.t)}-${id.slice(-6)}`;
  let n = 1;
  while (TAKEN.has(slug)) slug = `${slugify(s.t)}-${id.slice(-6)}-${n++}`;
  TAKEN.add(slug);
  TAKEN.add(s.t.toLowerCase());

  const variants = [];
  for (const [name, values] of s.v || []) {
    for (const value of values) {
      variants.push({ id: crypto.randomUUID(), name, value, price: 0 });
    }
  }

  const images = (s.img && s.img.length ? s.img : ['/placeholder-product.svg']).slice();
  const rating = Math.round((4.3 + ((i * 7) % 7) * 0.1) * 10) / 10; // 4.3 - 4.9
  const reviewCount = 6 + ((i * 13) % 55);

  db.Product.push({
    id,
    vendorId: approvedVendors[i % approvedVendors.length].id,
    categoryId: catIdBySlug[CAT_SLUG[s.c]],
    title: s.t,
    slug,
    description: s.d || `${s.t}. ${DESCRIPTIONS[s.c]}`,
    price: s.p,
    compareAtPrice: s.cmp ?? null,
    images,
    variants,
    stock: 20 + ((i * 17) % 130),
    sku: `KTU-NEW-${String(i + 1).padStart(3, '0')}`,
    featured: i % 4 === 0,
    active: true,
    averageRating: rating,
    reviewCount,
    createdAt: ts,
    updatedAt: ts,
  });
  added++;
}

fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');

// Verify by re-reading.
const check = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
console.log(`Products before: ${before}`);
console.log(`Products added:  ${added}`);
console.log(`Products after:  ${check.Product.length}`);
console.log(`Approved vendors used: ${approvedVendors.map((v) => v.storeName).join(', ')}`);
