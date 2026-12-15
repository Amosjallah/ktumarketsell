import '../src/load-env.js';
import { getSupabase } from '../src/lib/supabase.js';

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function run() {
  const sb = getSupabase();
  
  // Get Categories
  const { data: cats } = await sb.from('Category').select('id, slug').in('slug', ['mens-clothing', 'womens-clothing']);
  if (!cats || cats.length === 0) {
    console.error("Categories not found!");
    return;
  }
  const catIds = cats.map(c => c.id);

  // Get Products
  const { data: products } = await sb.from('Product').select('*').in('categoryId', catIds);
  console.log(`Found ${products.length} clothing products to update.`);

  for (const p of products) {
    const title = p.title.toLowerCase();
    let currentVariants = p.variants || [];
    let newVariantsToAdd = [];

    // Check if it's a bottom
    const isBottom = title.includes('pants') || title.includes('jeans') || title.includes('joggers') || title.includes('leggings');
    
    // Check if it's a top/outerwear/pajama
    const isTop = title.includes('shirt') || title.includes('jacket') || title.includes('parka') || title.includes('blouse') || title.includes('tank') || title.includes('blazer') || title.includes('suit') || title.includes('pajama');

    // Remove existing sizes if we ran this script before, to prevent duplicates
    currentVariants = currentVariants.filter(v => 
      v.name !== 'Size' && v.name !== 'Waist Size' && v.name !== 'Inseam' && v.name !== 'Fit'
    );

    if (isBottom) {
      // Add Waist Size
      const waists = ['28', '30', '32', '34', '36', '38'];
      waists.forEach(w => {
        newVariantsToAdd.push({ id: newId(), name: 'Waist Size', value: w, price: 0, image: '' });
      });
      // Add Inseam for Men's Bottoms
      if (cats.find(c => c.id === p.categoryId)?.slug === 'mens-clothing') {
        const inseams = ['30"', '32"', '34"'];
        inseams.forEach(i => {
          newVariantsToAdd.push({ id: newId(), name: 'Inseam', value: i, price: 0, image: '' });
        });
      }
    } else if (isTop) {
      // Add Size
      const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
      sizes.forEach(s => {
        newVariantsToAdd.push({ id: newId(), name: 'Size', value: s, price: 0, image: '' });
      });
      
      // Add Fit for Suits/Blazers/Dress Shirts
      if (title.includes('suit') || title.includes('blazer') || title.includes('dress shirt')) {
        const fits = ['Slim Fit', 'Regular Fit', 'Tailored Fit'];
        fits.forEach(f => {
          newVariantsToAdd.push({ id: newId(), name: 'Fit', value: f, price: 0, image: '' });
        });
      }
    } else {
      // Fallback, just add Standard Sizes
      const sizes = ['S', 'M', 'L', 'XL'];
      sizes.forEach(s => {
        newVariantsToAdd.push({ id: newId(), name: 'Size', value: s, price: 0, image: '' });
      });
    }

    const finalVariants = [...currentVariants, ...newVariantsToAdd];
    
    const { error } = await sb.from('Product').update({ variants: finalVariants }).eq('id', p.id);
    if (error) {
      console.error(`Failed to update ${p.title}: ${error.message}`);
    } else {
      console.log(`Updated ${p.title} with sizes.`);
    }
  }
  
  console.log("Done updating clothing sizing!");
}

run().catch(console.error);
