import fs from 'fs';
import path from 'path';
import https from 'https';

const avatars = [
  { name: 'avatar1.jpg', url: 'https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&h=400' },
  { name: 'avatar2.jpg', url: 'https://images.pexels.com/photos/1121796/pexels-photo-1121796.jpeg?auto=compress&cs=tinysrgb&h=400' },
  { name: 'avatar3.jpg', url: 'https://images.pexels.com/photos/1181519/pexels-photo-1181519.jpeg?auto=compress&cs=tinysrgb&h=400' }
];

const dir = 'C:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\avatars';

for (const item of avatars) {
  const dest = path.join(dir, item.name);
  const file = fs.createWriteStream(dest);
  https.get(item.url, res => {
    if (res.statusCode !== 200) {
      console.error(`Failed to get ${item.name}: ${res.statusCode}`);
    }
    res.pipe(file);
    file.on('finish', () => file.close(() => console.log(`Saved ${item.name}`)));
  }).on('error', err => {
    console.error(`Error on ${item.name}: ${err.message}`);
  });
}
