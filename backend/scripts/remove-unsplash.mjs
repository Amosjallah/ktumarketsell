import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

async function run() {
  const sb = getSupabase();
  const { data: products } = await sb.from('Product').select('*');

  if (!products) return;

  for (const p of products) {
    if (!p.images) continue;

    // Filter out Unsplash images
    const cleanImages = p.images.filter(img => !img.includes('unsplash.com'));
    
    // Clean variants
    let cleanVariants = p.variants ? [...p.variants] : [];
    cleanVariants = cleanVariants.map(v => {
      if (v.image && v.image.includes('unsplash.com')) {
        const { image, ...rest } = v;
        return rest; // remove image property
      }
      return v;
    });

    if (cleanImages.length !== p.images.length || JSON.stringify(cleanVariants) !== JSON.stringify(p.variants)) {
      await sb.from('Product').update({
        images: cleanImages,
        variants: cleanVariants,
        updatedAt: new Date().toISOString()
      }).eq('id', p.id);
      console.log(`Cleaned Unsplash images from: ${p.title}`);
    }
  }
  console.log("Cleanup complete!");
}

run().catch(console.error);
