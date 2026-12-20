// Run: node scripts/make-admin-hash.js <password>
// Keep the generated salt and hash in the private Admins Google Sheet.
const crypto = require('crypto');
const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Provide a password of at least 12 characters.');
  process.exit(1);
}
const salt = crypto.randomBytes(16).toString('hex');
const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
console.log(JSON.stringify({ salt, passwordHash }, null, 2));
