import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('./.env') });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const DB = {
  Fashion: {
    titles: [
      "Men's Athletic T-Shirt, Quick-Dry, Breathable Gym Wear, Workout Top",
      "Women's Summer Dress, Floral Print, Casual Sundress, Beach Wear",
      "Unisex Pullover Hoodie, Fleece Lined, Comfortable Everyday Sweatshirt",
      "Running Shorts, Built-in Liner, Zipper Pockets, Marathon Training",
      "Classic Denim Jacket, Vintage Wash, Button Up, Autumn Outerwear"
    ],
    variants: [
      { name: "Color", values: ["Black", "White", "Navy", "Red", "Grey"], colors: ["#000000", "#ffffff", "#000080", "#ff0000", "#808080"] }
    ],
    images: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=500&q=80",
      "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=500&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=500&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?w=500&q=80"
    ]
  },
  Beauty: {
    titles: [
      "Hydrating Face Cream, Daily Moisturizer, Anti-Aging, Sensitive Skin",
      "Matte Liquid Lipstick Set, Long-Lasting, Waterproof Makeup",
      "Vitamin C Serum, Brightening Formula, Dark Spot Corrector",
      "Exfoliating Body Scrub, Brown Sugar, Natural Oils, Smooth Skin",
      "Luxury Eyeshadow Palette, 12 High Pigment Colors, Shimmer & Matte"
    ],
    variants: [
      { name: "Shade", values: ["Rose", "Nude", "Crimson", "Coral", "Plum"], colors: ["#ff007f", "#e3bc9a", "#dc143c", "#ff7f50", "#dda0dd"] }
    ],
    images: [
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80",
      "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&q=80",
      "https://images.unsplash.com/photo-1598662972299-5408ddb8a3e9?w=500&q=80",
      "https://images.unsplash.com/photo-1590156546946-cb561be0dcba?w=500&q=80",
      "https://images.unsplash.com/photo-1512496115851-a1ab39da9811?w=500&q=80"
    ]
  },
  Electronics: {
    titles: [
      "Smart Watch Fitness Tracker, Heart Rate Monitor, Waterproof IP68",
      "True Wireless Earbuds, Bluetooth 5.2, Noise Cancelling, Charging Case",
      "10000mAh Power Bank, Fast Charging, Dual USB Output, Portable",
      "Mechanical Gaming Keyboard, RGB Backlit, Blue Switches, Ergonomic",
      "4K Action Camera, Wi-Fi, Wide Angle, Underwater Waterproof Case"
    ],
    variants: [
      { name: "Style", values: ["Standard Edition", "Pro Edition", "Elite Edition", "Max Edition", "Lite Edition"] }
    ],
    images: [
      "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=500&q=80",
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80",
      "https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=500&q=80",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500&q=80",
      "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=500&q=80"
    ]
  },
  Home: {
    titles: [
      "Ceramic Coffee Mug Set, Microwave Safe, Minimalist Design, Drinkware",
      "Cotton Throw Blanket, Knitted, Cozy Sofa Cover, Bedding Decor",
      "Aromatherapy Essential Oil Diffuser, Ultrasonic, LED Night Light",
      "Non-Stick Frying Pan, Granite Coating, Induction Compatible",
      "Memory Foam Pillow, Orthopedic Neck Support, Cooling Gel"
    ],
    variants: [
      { name: "Color", values: ["Stone", "Ivory", "Charcoal", "Sage", "Terracotta"], colors: ["#877F7D", "#FFFFF0", "#36454F", "#9DC183", "#E2725B"] }
    ],
    images: [
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80",
      "https://images.unsplash.com/photo-1514517604298-25fac111da64?w=500&q=80",
      "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=500&q=80",
      "https://images.unsplash.com/photo-1505691938895-1758d7bef511?w=500&q=80",
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500&q=80"
    ]
  },
  Stationery: {
    titles: [
      "Hardcover Leather Journal, Lined Pages, Bookmark Ribbon, Notebook",
      "Gel Pen Set, 12 Assorted Colors, Fine Point, Smooth Writing",
      "Desktop Organizer, Wood Pen Holder, Office Supplies Storage",
      "Weekly Planner Pad, Tear-Off Sheets, Undated, Productivity Schedule",
      "Calligraphy Marker Pen Set, Dual Tip, Brush lettering, Art Supplies"
    ],
    variants: [
      { name: "Pack Size", values: ["Single", "2-Pack", "3-Pack", "5-Pack", "10-Pack"] }
    ],
    images: [
      "https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&q=80",
      "https://images.unsplash.com/photo-1526738549149-8e8f8ab67c69?w=500&q=80",
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=500&q=80",
      "https://images.unsplash.com/photo-1531346878377-1541bc120017?w=500&q=80",
      "https://images.unsplash.com/photo-1517842645767-063804245648?w=500&q=80"
    ]
  }
};

function getRandomInt(max) {
  return Math.floor(Math.random() * max);
}

function getCategoryData(categoryName) {
  const name = categoryName?.toLowerCase() || '';
  if (name.includes('fashion') || name.includes('apparel')) return DB.Fashion;
  if (name.includes('beauty') || name.includes('care')) return DB.Beauty;
  if (name.includes('home') || name.includes('furniture')) return DB.Home;
  if (name.includes('stationery') || name.includes('supplies')) return DB.Stationery;
  return DB.Electronics; // Default
}

async function run() {
  const { data: products, error } = await sb.from('Product')
    .select('id, title, categoryId, Category(name)')
    .ilike('title', '%Premium Authentic%');

  if (error) {
    console.error('Error fetching products:', error);
    return;
  }

  console.log(`Found ${products.length} placeholder products to update.`);

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const catData = getCategoryData(p.Category?.name);
    
    // Pick a random title from the category's robust titles
    const newTitle = catData.titles[i % catData.titles.length];
    const newSlug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now() + i;
    const newDescription = `Experience top-tier quality with this ${p.Category?.name} product. Designed with meticulous attention to detail, extensive durability testing, and an elegant modern style perfect for any lifestyle.`;
    
    // Build Exactly 5 variants
    const variantTemplate = catData.variants[0];
    const newVariants = [];
    for (let v = 0; v < 5; v++) {
      const vImage = catData.images[v]; // 5 distinct images
      const vVal = variantTemplate.values[v];
      const variantObj = {
        id: `v_${p.id.slice(0,4)}_${v}`,
        name: variantTemplate.name,
        value: vVal,
        image: vImage,
        price: v * 5 // varying price modifier
      };
      if (variantTemplate.colors) {
        variantObj.colorCode = variantTemplate.colors[v];
      }
      newVariants.push(variantObj);
    }

    const { error: updateError } = await sb.from('Product')
      .update({
        title: newTitle,
        slug: newSlug,
        description: newDescription,
        images: catData.images, // Assign all 5 images to the main product array
        variants: newVariants,
        price: Math.floor(Math.random() * 100) + 20,
        compareAtPrice: Math.floor(Math.random() * 50) + 120,
        averageRating: (Math.random() * 1.5 + 3.5).toFixed(1), // 3.5 to 5.0
        reviewCount: Math.floor(Math.random() * 500) + 10,
        updatedAt: new Date().toISOString()
      })
      .eq('id', p.id);

    if (updateError) {
      console.error(`Failed to update ${p.id}:`, updateError);
    } else {
      console.log(`Updated: ${newTitle}`);
    }
  }

  console.log('Mass update complete!');
}

run();
