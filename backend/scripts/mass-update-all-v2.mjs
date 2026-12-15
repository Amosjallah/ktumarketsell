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

// Function to format URL
const u = (id) => `https://images.unsplash.com/photo-${id}?w=500&q=80`;

const DB = {
  Fashion: {
    titles: [
      "Men's Athletic T-Shirt, Quick-Dry, Breathable Gym Wear, Workout Top",
      "Women's Summer Dress, Floral Print, Casual Sundress, Beach Wear",
      "Unisex Pullover Hoodie, Fleece Lined, Comfortable Everyday Sweatshirt",
      "Running Shorts, Built-in Liner, Zipper Pockets, Marathon Training",
      "Classic Aviator Sunglasses, Polarized UV400 Protection, Lightweight Metal Frame"
    ],
    variants: [
      { name: "Color", values: ["Black", "White", "Navy", "Red", "Grey"], colors: ["#000000", "#ffffff", "#000080", "#ff0000", "#808080"] }
    ],
    images: [
      "/images/variants/fashion_variant_1.png",
      "/images/variants/fashion_variant_2.png",
      u("1521572163474-6864f9cf17ab"),
      u("1576566588028-4147f3842f27"),
      u("1503341504253-dff4815485f1")
    ],
    sunglassImages: [
      "/images/variants/sunglasses_variant_1.png",
      "/images/variants/sunglasses_variant_2.png",
      "/images/variants/sunglasses_variant_3.png",
      "/images/variants/sunglasses_variant_4.png",
      "/images/variants/sunglasses_variant_5.png"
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
      "/images/variants/beauty_variant_1.png",
      "/images/variants/beauty_variant_2.png",
      "/images/variants/beauty_variant_3.png",
      "/images/variants/beauty_variant_4.png",
      "/images/variants/beauty_variant_5.png"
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
      { name: "Style", values: ["Matte Black", "Glossy White", "Navy Blue", "Rose Gold", "Bright Red"] }
    ],
    images: [
      "/images/variants/tech_variant_1.png",
      "/images/variants/tech_variant_2.png",
      "/images/variants/tech_variant_3.png",
      "/images/variants/tech_variant_4.png",
      "/images/variants/tech_variant_5.png"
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
      u("1513694203232-719a280e022f"),
      u("1524758631624-e2822e304c36"),
      u("1584622650111-993a426fbf0a"),
      u("1527719327859-c6ce80353573"),
      u("1503342217505-b0a15ec3261c")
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
      { name: "Style", values: ["Classic", "Modern", "Vintage", "Minimal", "Premium"] }
    ],
    images: [
      u("1544816155-12df9643f363"),
      u("1580582932707-520aed937b7b"),
      u("1456735190827-d1262f71b8a3"),
      u("1497034825429-c343d7c6a68f"),
      u("1434030216411-0b793f4b4173")
    ]
  }
};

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
    .select('id, title, categoryId, Category(name)');

  if (error) {
    console.error('Error fetching products:', error);
    return;
  }

  console.log(`Found ${products.length} products to 100% sweep.`);

  let updatedCount = 0;
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const catData = getCategoryData(p.Category?.name);
    
    const newTitle = catData.titles[i % catData.titles.length];
    const newSlug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now() + i;
    const newDescription = `Experience top-tier quality with this ${p.Category?.name} product. Designed with meticulous attention to detail, extensive durability testing, and an elegant modern style perfect for any lifestyle.`;
    
    let imageArrayToUse = catData.images;
    if (newTitle.includes("Sunglasses")) {
      imageArrayToUse = DB.Fashion.sunglassImages;
    }

    const variantTemplate = catData.variants[0];
    const newVariants = [];
    for (let v = 0; v < 5; v++) {
      const vImage = imageArrayToUse[v]; 
      const vVal = variantTemplate.values[v];
      const variantObj = {
        id: `v_${p.id.slice(0,4)}_${v}`,
        name: variantTemplate.name,
        value: vVal,
        image: vImage,
        price: v * 5 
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
        images: imageArrayToUse,
        variants: newVariants,
        updatedAt: new Date().toISOString()
      })
      .eq('id', p.id);

    if (updateError) {
      console.error(`Failed to update ${p.id}:`, updateError);
    } else {
      updatedCount++;
    }
  }

  console.log(`Mass 100% sweep complete! Updated ${updatedCount} products.`);
}

run();
