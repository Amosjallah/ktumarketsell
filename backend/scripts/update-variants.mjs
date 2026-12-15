import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

const updates = [
  { match: "Men's Classic Fit Dress Shirt%", premiumValue: "Light Blue", premiumImg: '/images/products/mens_shirt_premium.png' },
  { match: "Premium Tailored Men's Suit%", premiumValue: "Charcoal Grey", premiumImg: '/images/products/mens_suit_premium.png' },
  { match: "Essential Crewneck Cotton T-Shirt%", premiumValue: "Heather Grey", premiumImg: '/images/products/mens_tshirt_premium.png' },
  { match: "Slim Fit Stretch Chino Pants%", premiumValue: "Navy", premiumImg: '/images/products/mens_chinos_premium.png' },
  { match: "Men's Activewear Performance Joggers%", premiumValue: "Dark Grey", premiumImg: '/images/products/mens_joggers_premium.png' }
];

async function run() {
  const sb = getSupabase();

  for (const u of updates) {
    const { data: product } = await sb.from('Product').select('*').ilike('title', u.match).maybeSingle();
    if (product) {
      // Add the new variant image to the product's main images array so it appears in the gallery
      const currentImages = product.images || [];
      const newImages = currentImages.includes(u.premiumImg) ? currentImages : [...currentImages, u.premiumImg];

      // Update the specific variant in the variants array
      const newVariants = (product.variants || []).map(v => {
        if (v.value === u.premiumValue) {
          return { ...v, image: u.premiumImg };
        }
        return v;
      });
      
      const { error } = await sb.from('Product')
        .update({ images: newImages, variants: newVariants })
        .eq('id', product.id);
        
      if (error) {
        console.error("Error updating", u.match, error.message);
      } else {
        console.log("Successfully wired variant images for:", product.title);
      }
    }
  }
}

run().catch(console.error);
