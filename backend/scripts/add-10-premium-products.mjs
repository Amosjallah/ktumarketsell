import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';
import { newId } from '../src/lib/ids.js';
import { slugify } from '../src/utils/slugify.js';

function nowIso() {
  return new Date().toISOString();
}

async function run() {
  const sb = getSupabase();
  const { data: vendors } = await sb.from('Vendor').select('id').eq('approvalStatus', 'approved');
  const { data: categories } = await sb.from('Category').select('id, name');

  if (!vendors.length || !categories.length) throw new Error("No vendors or categories");

  const vId = vendors[0].id;
  const getCatId = (name) => categories.find(c => c.name.toLowerCase() === name.toLowerCase())?.id || categories[0].id;

  const products = [
    {
      title: "Luxury Automatic Mechanical Men's Watch, Silver Steel Band, Sapphire Crystal, 50m Water Resistant",
      description: "Experience premium timekeeping with this meticulously crafted mechanical watch. Featuring an elegant silver stainless steel band, a durable sapphire crystal dial, and precision automatic movement.",
      cat: "Fashion",
      price: 850,
      compareAtPrice: 1200,
      images: ["/images/products/premium_watch.png"],
      variants: [
        { id: newId(), name: "Color", value: "Silver", price: 0 },
        { id: newId(), name: "Color", value: "Rose Gold", price: 150 },
        { id: newId(), name: "Strap Material", value: "Steel", price: 0 },
        { id: newId(), name: "Strap Material", value: "Genuine Leather", price: -50 }
      ]
    },
    {
      title: "Professional Studio Over-Ear Headphones, Active Noise Cancelling, Matte Black, Leather Earpads",
      description: "Immerse yourself in high-resolution audio with our professional studio headphones. Features active noise cancellation, deep bass response, and ultra-plush leather earpads for all-day comfort.",
      cat: "Electronics",
      price: 299,
      compareAtPrice: 399,
      images: ["/images/products/premium_headphones.png"],
      variants: [
        { id: newId(), name: "Color", value: "Matte Black", price: 0 },
        { id: newId(), name: "Color", value: "Arctic White", price: 20 },
        { id: newId(), name: "Edition", value: "Standard", price: 0 },
        { id: newId(), name: "Edition", value: "Pro (Wireless)", price: 100 }
      ]
    },
    {
      title: "Premium Women's Leather Tote Handbag, Camel Brown, Gold Hardware, Large Capacity Designer Bag",
      description: "Elevate your everyday style with this luxury women's tote bag. Crafted from genuine top-grain leather in a stunning camel brown, finished with elegant gold-tone hardware and ample storage space.",
      cat: "Fashion",
      price: 450,
      compareAtPrice: 600,
      images: ["/images/products/leather_tote_bag.png"],
      variants: [
        { id: newId(), name: "Size", value: "Standard", price: 0 },
        { id: newId(), name: "Size", value: "Large", price: 80 },
        { id: newId(), name: "Color", value: "Camel Brown", price: 0 },
        { id: newId(), name: "Color", value: "Midnight Black", price: 0 }
      ]
    },
    {
      title: "Custom Mechanical Gaming Keyboard, White Chassis, Pastel Keycaps, RGB Backlight, Tactile Switches",
      description: "The ultimate typing and gaming experience. This custom mechanical keyboard features a pristine white chassis, gorgeous pastel keycaps, and a fully customizable RGB backlight system with hot-swappable switches.",
      cat: "Electronics",
      price: 189,
      compareAtPrice: 249,
      images: ["/images/products/mechanical_keyboard.png"],
      variants: [
        { id: newId(), name: "Switch Type", value: "Linear (Quiet)", price: 0 },
        { id: newId(), name: "Switch Type", value: "Tactile (Clicky)", price: 15 },
        { id: newId(), name: "Layout", value: "75%", price: 0 },
        { id: newId(), name: "Layout", value: "Full Size", price: 40 }
      ]
    },
    {
      title: "Ultra-Thin Modern 15-inch Laptop, Brushed Aluminum Silver, 16GB RAM, 1TB SSD, Professional Notebook",
      description: "Power meets portability. This ultra-thin laptop features a gorgeous brushed aluminum chassis, lightning-fast performance, and a stunning high-resolution display perfect for creators and professionals.",
      cat: "Electronics",
      price: 1299,
      compareAtPrice: 1599,
      images: ["/images/products/premium_laptop.png"],
      variants: [
        { id: newId(), name: "Storage", value: "512GB SSD", price: -100 },
        { id: newId(), name: "Storage", value: "1TB SSD", price: 0 },
        { id: newId(), name: "Storage", value: "2TB SSD", price: 250 },
        { id: newId(), name: "RAM", value: "16GB", price: 0 },
        { id: newId(), name: "RAM", value: "32GB", price: 200 }
      ]
    },
    {
      title: "Ergonomic Modern Office Chair, Mesh Back, Adjustable Lumbar Support, Sleek Black Executive Design",
      description: "Work in ultimate comfort. This premium ergonomic office chair features a breathable mesh back, fully adjustable 3D armrests, and dynamic lumbar support to keep your posture perfect all day.",
      cat: "Home",
      price: 349,
      compareAtPrice: 499,
      images: ["/images/products/office_chair.png"],
      variants: [
        { id: newId(), name: "Color", value: "Black", price: 0 },
        { id: newId(), name: "Color", value: "Grey", price: 20 },
        { id: newId(), name: "Add-ons", value: "None", price: 0 },
        { id: newId(), name: "Add-ons", value: "Headrest", price: 45 }
      ]
    },
    {
      title: "Professional Quadcopter Drone, 4K HDR Camera, 3-Axis Gimbal, Matte Grey Aerodynamic Finish",
      description: "Capture the world from above. This professional drone features a stunning 4K HDR camera stabilized by a 3-axis gimbal, intelligent obstacle avoidance, and a 45-minute flight time.",
      cat: "Electronics",
      price: 899,
      compareAtPrice: 1199,
      images: ["/images/products/drone_camera.png"],
      variants: [
        { id: newId(), name: "Bundle", value: "Standard", price: 0 },
        { id: newId(), name: "Bundle", value: "Fly More Combo", price: 250 },
        { id: newId(), name: "Care Plan", value: "None", price: 0 },
        { id: newId(), name: "Care Plan", value: "1-Year Accidental", price: 99 }
      ]
    },
    {
      title: "Luxury Amber Perfume, Elegant Gold Cap Glass Bottle, Long-Lasting Floral Wood Scent, 100ml",
      description: "A signature scent that captivates. This luxury perfume blends warm amber notes with delicate florals and rich woods, presented in a stunning glass bottle with an elegant gold cap.",
      cat: "Beauty",
      price: 185,
      compareAtPrice: 220,
      images: ["/images/products/luxury_perfume.png"],
      variants: [
        { id: newId(), name: "Size", value: "50ml", price: -60 },
        { id: newId(), name: "Size", value: "100ml", price: 0 },
        { id: newId(), name: "Engraving", value: "No", price: 0 },
        { id: newId(), name: "Engraving", value: "Custom Initials", price: 25 }
      ]
    },
    {
      title: "Premium Eco-Friendly Yoga Mat, Deep Ocean Blue, Non-Slip Textured Surface, 6mm Thickness",
      description: "Enhance your practice with this premium, eco-friendly yoga mat. It features a high-density 6mm cushion for joint protection and a textured non-slip surface for perfect grip even in hot yoga.",
      cat: "Home",
      price: 75,
      compareAtPrice: 110,
      images: ["/images/products/yoga_mat.png"],
      variants: [
        { id: newId(), name: "Color", value: "Ocean Blue", price: 0 },
        { id: newId(), name: "Color", value: "Forest Green", price: 0 },
        { id: newId(), name: "Thickness", value: "6mm (Standard)", price: 0 },
        { id: newId(), name: "Thickness", value: "8mm (Extra Cushion)", price: 15 }
      ]
    },
    {
      title: "Minimalist LED Desk Lamp, Brushed Brass Finish, Adjustable Arm, Touch Control Dimmable Light",
      description: "Illuminate your workspace with style. This minimalist LED desk lamp features a luxurious brushed brass finish, a fully adjustable architectural arm, and touch-sensitive dimming controls.",
      cat: "Home",
      price: 125,
      compareAtPrice: 165,
      images: ["/images/products/desk_lamp.png"],
      variants: [
        { id: newId(), name: "Finish", value: "Brushed Brass", price: 0 },
        { id: newId(), name: "Finish", value: "Matte Black", price: -10 },
        { id: newId(), name: "Bulb Temp", value: "Warm White", price: 0 },
        { id: newId(), name: "Bulb Temp", value: "Adjustable RGB", price: 30 }
      ]
    }
  ];

  for (const p of products) {
    const pid = newId();
    const ts = nowIso();
    const slug = `${slugify(p.title)}-${pid.slice(-6)}`;
    
    await sb.from('Product').insert({
      id: pid,
      vendorId: vId,
      categoryId: getCatId(p.cat),
      title: p.title,
      slug: slug,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      stock: 100,
      featured: true,
      images: p.images,
      variants: p.variants,
      averageRating: 0,
      reviewCount: 0,
      active: true,
      updatedAt: ts
    });
    console.log(`Created: ${p.title}`);
  }
  
  console.log("Successfully injected 10 Premium Products!");
}

run().catch(console.error);
