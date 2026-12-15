import https from 'https';

const ids = [
  // Fashion / T-Shirts
  "1521572163474-6864f9cf17ab", "1576566588028-4147f3842f27", "1503341504253-dff4815485f1",
  "1583743814966-8936f5b7be1a", "1529374255404-311a2a4f1fd9", "1503342217505-b0a15ec3261c",
  "1527719327859-c6ce80353573", "1489987701169-8069f47fc92a", "1523381210434-271e8be1f52b",
  // Home / Decor
  "1513694203232-719a280e022f", "1514517604298-25fac111da64", "1524758631624-e2822e304c36",
  "1505691938895-1758d7bef511", "1584622650111-993a426fbf0a", "1538688425618-f822d5f2fbb1",
  "1505693314120-0d443865891f", "1499933374294-458f0517f8a4", "1484101403630-f28ca8d14302",
  // Stationery
  "1544816155-12df9643f363", "1526738549149-8e8f8ab67c69", "1580582932707-520aed937b7b",
  "1531346878377-1541bc120017", "1517842645767-063804245648", "1456735190827-d1262f71b8a3",
  "1497034825429-c343d7c6a68f", "1503694978374-8a2fa8305eb5", "1434030216411-0b793f4b4173"
];

function checkImage(id) {
  return new Promise((resolve) => {
    const url = `https://images.unsplash.com/photo-${id}?w=500&q=80`;
    https.get(url, (res) => {
      resolve({ id, status: res.statusCode, url: url });
    }).on('error', () => resolve({ id, status: 0 }));
  });
}

async function run() {
  const working = [];
  for (const id of ids) {
    const res = await checkImage(id);
    if (res.status === 200) {
      working.push(res.url);
      console.log('✅ ' + res.url);
    } else {
      console.log('❌ ' + res.url + ' (' + res.status + ')');
    }
  }
  console.log(`\nFound ${working.length} working images!`);
}

run();
