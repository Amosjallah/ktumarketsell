import fs from 'fs';
import path from 'path';
import https from 'https';

const url = 'https://images.pexels.com/photos/4393426/pexels-photo-4393426.jpeg?auto=compress&cs=tinysrgb&w=800';
const dir = 'C:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\home';
const dest = path.join(dir, 'delivery.jpg');

if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const file = fs.createWriteStream(dest);
https.get(url, res => {
  if (res.statusCode !== 200) {
    console.error(`Failed to get delivery image: ${res.statusCode}`);
  }
  res.pipe(file);
  file.on('finish', () => file.close(() => console.log('Saved delivery.jpg')));
}).on('error', err => {
  console.error(`Error: ${err.message}`);
});
