import fs from 'fs';
import path from 'path';
import https from 'https';

async function run() {
  console.log("Fetching search results...");
  const searchUrl = 'https://unsplash.com/s/photos/ghana-portrait';
  
  const html = await new Promise((resolve, reject) => {
    https.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36'
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', reject);
  });

  // Find image urls: "https://images.unsplash.com/photo-123456789-abcdef?..."
  const regex = /https:\/\/images\.unsplash\.com\/photo-[a-zA-Z0-9\-]+\?[^"']+/g;
  const matches = [...new Set(html.match(regex) || [])];
  
  // Filter for those that look like primary grid images (w=400 or auto=format)
  const imageLinks = matches.filter(url => url.includes('w=') || url.includes('auto=format'));
  
  if (imageLinks.length < 3) {
    console.error("Not enough images found!", imageLinks.length);
    // fallback urls
    imageLinks.push('https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=400&q=80');
    imageLinks.push('https://images.unsplash.com/photo-1523824922871-fe6d68ab91d0?auto=format&fit=crop&w=400&q=80');
    imageLinks.push('https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=400&q=80');
  }

  // Deduplicate base IDs
  const uniqueUrls = [];
  const seenIds = new Set();
  for (const url of imageLinks) {
    const id = url.split('?')[0];
    if (!seenIds.has(id)) {
      seenIds.add(id);
      uniqueUrls.push(url);
    }
  }

  const avatars = [
    { name: 'avatar1.jpg', url: uniqueUrls[0] },
    { name: 'avatar2.jpg', url: uniqueUrls[1] },
    { name: 'avatar3.jpg', url: uniqueUrls[2] }
  ];

  const dir = 'C:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\avatars';
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  for (const item of avatars) {
    console.log(`Downloading ${item.name} from ${item.url.substring(0, 50)}...`);
    const dest = path.join(dir, item.name);
    
    // Fix width to 200 for smaller size
    const finalUrl = item.url.replace(/w=\d+/, 'w=200').replace(/q=\d+/, 'q=80');
    
    await new Promise((resolve, reject) => {
      const file = fs.createWriteStream(dest);
      https.get(finalUrl, res => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          https.get(res.headers.location, redirectRes => {
            redirectRes.pipe(file);
          });
        } else {
          res.pipe(file);
        }
        file.on('finish', () => {
          file.close(resolve);
        });
      }).on('error', err => {
        fs.unlink(dest, () => {});
        reject(err);
      });
    });
    console.log(`Saved ${item.name}`);
  }
}

run().catch(console.error);
