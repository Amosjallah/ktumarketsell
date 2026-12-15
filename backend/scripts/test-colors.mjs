import https from 'https';

const ids = [
  // Shoes (Black, White, Red, Blue, Green)
  "1595950653106-6eb8aca14abc",
  "1600185365483-26d7a4cc0519",
  "1542291026-7eec264c27ff",
  "1539185441755-769473a23570",
  "1606107557195-0e29a4b5b4aa",
  // T-Shirts (Black, White, Red, Blue, Grey)
  "1521572163474-6864f9cf17ab",
  "1529374255404-311a2a4f1fd9",
  "1503342217505-b0a15ec3261c",
  "1583743814966-8936f5b7be1a",
  "1503341504253-dff4815485f1"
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
  console.log(`\nFound ${working.length}/10 working images!`);
}

run();
