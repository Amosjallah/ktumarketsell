import fs from 'fs';
import path from 'path';
import https from 'https';

async function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function run() {
  const json = await fetchJson('https://unsplash.com/napi/search/photos?query=african%20man%20portrait&per_page=5');
  const results = json.results;
  if (!results || results.length === 0) {
    console.error("No results found via NAPI");
    return;
  }
  
  // Pick the first result's small URL
  const imgUrl = results[0].urls.small;
  console.log("Found valid image:", imgUrl);
  
  const dest = 'C:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\avatars\\avatar2.jpg';
  await new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(imgUrl, res => {
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', reject);
  });
  console.log("Successfully downloaded valid African man portrait.");
}

run().catch(console.error);
