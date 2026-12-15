import https from 'https';

function fetchProducts() {
  return new Promise((resolve, reject) => {
    https.get('https://dummyjson.com/products?limit=200', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function run() {
  try {
    const data = await fetchProducts();
    const products = data.products;
    console.log(`Fetched ${products.length} products.`);
    
    // Check how many have at least 4 images
    const withManyImages = products.filter(p => p.images && p.images.length >= 4);
    console.log(`Products with >= 4 images: ${withManyImages.length}`);
    
    // Print first 3 for inspection
    for (let i = 0; i < Math.min(3, withManyImages.length); i++) {
      const p = withManyImages[i];
      console.log(`\nTitle: ${p.title}`);
      console.log(`Category: ${p.category}`);
      console.log(`Images: ${p.images.length}`);
      console.log(`Images array:`, p.images);
    }
  } catch (err) {
    console.error(err);
  }
}

run();
