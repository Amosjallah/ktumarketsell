import fs from 'fs';
import bcrypt from 'bcryptjs';

const dbPath = '../mock-db.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

console.log('--- ALL REGISTERED ACCOUNTS IN DATABASE ---');
db.User.forEach((u, i) => {
  const isAdmin = bcrypt.compareSync('Admin12345!', u.password);
  const isVendor = bcrypt.compareSync('Vendor123!', u.password);
  const isCustomer = bcrypt.compareSync('Customer123!', u.password);
  
  console.log(`${i + 1}. Name: "${u.name}"`);
  console.log(`   Email: "${u.email}"`);
  console.log(`   Role: "${u.role}"`);
  console.log(`   Password 'Admin12345!': ${isAdmin}`);
  console.log(`   Password 'Vendor123!': ${isVendor}`);
  console.log(`   Password 'Customer123!': ${isCustomer}`);
  console.log('-----------------------------------------');
});
