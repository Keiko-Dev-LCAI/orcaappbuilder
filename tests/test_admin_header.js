const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
for (const name of ['lighttube', 'lighttunes']) {
  const text = fs.readFileSync(path.join(root, 'templates', name, 'index.html'), 'utf8');
  if (!text.includes("headers: {'X-Admin-Key': key}")) {
    console.error(name + ' does not send the admin check in a header');
    process.exit(1);
  }
  if (text.includes('moderation-lists?adminKey=')) {
    console.error(name + ' still puts the admin check in the address');
    process.exit(1);
  }
}
console.log('ADMIN HEADER OK');
