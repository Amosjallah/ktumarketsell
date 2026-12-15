import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  
  const mapping = [
    {
      keyword: "Luxury Automatic Mechanical",
      newImage: "/images/products/watch_rosegold.png",
      variantTarget: { name: "Color", value: "Rose Gold" }
    },
    {
      keyword: "Professional Studio Over-Ear",
      newImage: "/images/products/headphones_white.png",
      variantTarget: { name: "Color", value: "Arctic White" }
    },
    {
      keyword: "Leather Tote Handbag",
      newImage: "/images/products/tote_black.png",
      variantTarget: { name: "Color", value: "Midnight Black" }
    },
    {
      keyword: "Custom Mechanical Gaming",
      newImage: "/images/products/keyboard_black.png",
      variantTarget: { name: "Switch Type", value: "Tactile (Clicky)" }
    },
    {
      keyword: "Ultra-Thin Modern 15-inch",
      newImage: "/images/products/laptop_grey.png",
      variantTarget: { name: "Storage", value: "2TB SSD" } 
    },
    {
      keyword: "Ergonomic Modern Office",
      newImage: "/images/products/chair_grey.png",
      variantTarget: { name: "Color", value: "Grey" }
    },
    {
      keyword: "Professional Quadcopter Drone",
      newImage: "/images/products/drone_white.png",
      variantTarget: { name: "Bundle", value: "Fly More Combo" }
    }
  ];

  for (const map of mapping) {
    const { data: products } = await sb.from('Product')
      .select('*')
      .ilike('title', `%${map.keyword}%`);
      
    if (products && products.length > 0) {
      for (const p of products) {
        // 1. Add to main images array
        const images = [...(p.images || [])];
        if (!images.includes(map.newImage)) {
          images.push(map.newImage);
        }
        
        // 2. Update specific variant to have the 'image' property
        let updatedVariants = p.variants ? [...p.variants] : [];
        updatedVariants = updatedVariants.map(v => {
          if (v.name === map.variantTarget.name && v.value === map.variantTarget.value) {
            return { ...v, image: map.newImage };
          }
          if (v.name === map.variantTarget.name && v.value !== map.variantTarget.value && !v.image && images[0]) {
            return { ...v, image: images[0] };
          }
          return v;
        });

        await sb.from('Product').update({
          images,
          variants: updatedVariants,
          updatedAt: new Date().toISOString()
        }).eq('id', p.id);
        
        console.log(`Updated gallery and variants for: ${p.title}`);
      }
    } else {
       console.log(`No product found for keyword: ${map.keyword}`);
    }
  }
  console.log("Done updating variants!");
}

run().catch(console.error);
