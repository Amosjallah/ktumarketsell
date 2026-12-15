import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  
  const mapping = [
    {
      keyword: "Luxury Automatic Mechanical",
      extraImages: [
        "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&q=80",
        "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?w=800&q=80",
        "https://images.unsplash.com/photo-1622434641406-a158123450f9?w=800&q=80"
      ]
    },
    {
      keyword: "Professional Studio Over-Ear",
      extraImages: [
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80",
        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800&q=80",
        "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&q=80"
      ]
    },
    {
      keyword: "Leather Tote Handbag",
      extraImages: [
        "https://images.unsplash.com/photo-1584916201218-f4242ceb4809?w=800&q=80",
        "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80",
        "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800&q=80"
      ]
    },
    {
      keyword: "Custom Mechanical Gaming",
      extraImages: [
        "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&q=80",
        "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=800&q=80",
        "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=800&q=80"
      ]
    },
    {
      keyword: "Ultra-Thin Modern 15-inch",
      extraImages: [
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80",
        "https://images.unsplash.com/photo-1531297172868-24359ea9114d?w=800&q=80",
        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80"
      ]
    },
    {
      keyword: "Ergonomic Modern Office",
      extraImages: [
        "https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?w=800&q=80",
        "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800&q=80",
        "https://images.unsplash.com/photo-1592078615290-033ee584e267?w=800&q=80"
      ]
    },
    {
      keyword: "Professional Quadcopter Drone",
      extraImages: [
        "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=800&q=80",
        "https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800&q=80",
        "https://images.unsplash.com/photo-1524143878510-ce42fbcd3c6b?w=800&q=80"
      ]
    },
    {
      keyword: "Luxury Amber Perfume",
      missingVariantTarget: { name: "Size", value: "50ml", image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80" },
      extraImages: [
        "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=800&q=80",
        "https://images.unsplash.com/photo-1595425970377-c9703bc48b2d?w=800&q=80",
        "https://images.unsplash.com/photo-1616401784845-180882ba9ba8?w=800&q=80"
      ]
    },
    {
      keyword: "Premium Eco-Friendly Yoga Mat",
      missingVariantTarget: { name: "Color", value: "Forest Green", image: "https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=800&q=80" },
      extraImages: [
        "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&q=80",
        "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
        "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80"
      ]
    },
    {
      keyword: "Minimalist LED Desk Lamp",
      missingVariantTarget: { name: "Finish", value: "Matte Black", image: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&q=80" },
      extraImages: [
        "https://images.unsplash.com/photo-1534069818815-3733cc823ca5?w=800&q=80",
        "https://images.unsplash.com/photo-1505693314120-0d443867891c?w=800&q=80",
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80"
      ]
    }
  ];

  for (const map of mapping) {
    const { data: products } = await sb.from('Product')
      .select('*')
      .ilike('title', `%${map.keyword}%`);
      
    if (products && products.length > 0) {
      for (const p of products) {
        
        let images = [...(p.images || [])];
        
        // Push 3 extra images to gallery
        for (const extra of map.extraImages) {
          if (!images.includes(extra)) images.push(extra);
        }

        // Fix missing variants if defined
        let updatedVariants = p.variants ? [...p.variants] : [];
        if (map.missingVariantTarget) {
           if (!images.includes(map.missingVariantTarget.image)) {
             images.push(map.missingVariantTarget.image);
           }
           updatedVariants = updatedVariants.map(v => {
             if (v.name === map.missingVariantTarget.name && v.value === map.missingVariantTarget.value) {
               return { ...v, image: map.missingVariantTarget.image };
             }
             if (v.name === map.missingVariantTarget.name && v.value !== map.missingVariantTarget.value && !v.image && images[0]) {
               return { ...v, image: images[0] };
             }
             return v;
           });
        }

        await sb.from('Product').update({
          images,
          variants: updatedVariants,
          updatedAt: new Date().toISOString()
        }).eq('id', p.id);
        
        console.log(`Attached 3+ extra images & fixed variants for: ${p.title}`);
      }
    } else {
       console.log(`No product found for keyword: ${map.keyword}`);
    }
  }
  console.log("Done expanding galleries!");
}

run().catch(console.error);
