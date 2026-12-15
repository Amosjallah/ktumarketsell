import fs from 'fs';
import path from 'path';
import https from 'https';

const url = 'https://randomuser.me/api/portraits/men/33.jpg';
const dest = 'C:\\Users\\EVANSCO TECH\\Desktop\\multiti\\frontend\\public\\images\\avatars\\avatar2.jpg';

const file = fs.createWriteStream(dest);
https.get(url, function(response) {
  if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
    https.get(response.headers.location, function(redirectRes) {
      redirectRes.pipe(file);
    });
  } else {
    response.pipe(file);
  }
  file.on('finish', function() {
    file.close(() => console.log('Downloaded avatar2.jpg successfully.'));
  });
}).on('error', function(err) {
  fs.unlink(dest, () => {});
  console.error(`Error downloading: ${err.message}`);
});
