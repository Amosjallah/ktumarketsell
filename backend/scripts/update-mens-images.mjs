import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

const updates = [
  { match: "Men's Classic Fit Dress Shirt%", img: '/images/products/mens_shirt_main.png' },
  { match: "Premium Tailored Men's Suit%", img: '/images/products/mens_suit_main.png' },
  { match: "Essential Crewneck Cotton T-Shirt%", img: '/images/products/mens_tshirt_main.png' },
  { match: "Slim Fit Stretch Chino Pants%", img: '/images/products/mens_chinos_main.png' },
  { match: "Men's Activewear Performance Joggers%", img: '/images/products/mens_joggers_main.png' },
  { match: "Vintage Wash Denim Jacket%", img: '/images/products/mens_jacket_main.png' },
  { match: "Heavyweight Winter Parka%", img: '/images/products/mens_parka_main.png' }
];

async function run() {
  const sb = getSupabase();

  for (const u of updates) {
    const { data: product } = await sb.from('Product').select('*').ilike('title', u.match).maybeSingle();
    if (product) {
      // Clean up variant images to use the new stunning main image (since they were dummy text before)
      const newVariants = (product.variants || []).map(v => ({ ...v, image: u.img }));
      
      const { error } = await sb.from('Product')
        .update({ images: [u.img], variants: newVariants })
        .eq('id', product.id);
        
      if (error) {
        console.error("Error updating", u.match, error.message);
      } else {
        console.log("Successfully updated high-res images for:", product.title);
      }
    }
  }
}

run().catch(console.error);
