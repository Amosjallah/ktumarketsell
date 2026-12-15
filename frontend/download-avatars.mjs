import fs from 'fs';
import path from 'path';
import https from 'https';

const urls = [
  {
    name: 'avatar1.jpg', // Ama Mensah
    url: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=200&q=80'
  },
  {
    name: 'avatar2.jpg', // Kwame Osei
    url: 'https://images.unsplash.com/photo-1523824922871-fe6d68ab91d0?auto=format&fit=crop&w=200&q=80'
  },
  {
    name: 'avatar3.jpg', // Abena Appiah
    url: 'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=200&q=80'
  }
];

const dir = 'C:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\avatars';

if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

urls.forEach(item => {
  const dest = path.join(dir, item.name);
  const file = fs.createWriteStream(dest);
  https.get(item.url, function(response) {
    if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
      https.get(response.headers.location, function(redirectRes) {
        redirectRes.pipe(file);
      });
    } else {
      response.pipe(file);
    }
    file.on('finish', function() {
      file.close(() => console.log(`Downloaded ${item.name}`));
    });
  }).on('error', function(err) {
    fs.unlink(dest, () => {});
    console.error(`Error downloading ${item.name}: ${err.message}`);
  });
});
