const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [];
const re = /<script\s[^>]*src="([^"]+)"/g;
let m;
while ((m = re.exec(page))) scripts.push(m[1]);
const remote = scripts.filter(function (src) { return /^https?:/i.test(src); });
if (remote.length) {
  console.error('a page script still loads from another site');
  process.exit(1);
}
if (!page.includes('http-equiv="Content-Security-Policy"') || !page.includes("script-src 'self'")) {
  console.error('the page policy does not limit scripts to this site');
  process.exit(1);
}
if (page.includes('frame-ancestors')) {
  console.error('the meta policy claims a frame rule it cannot set');
  process.exit(1);
}
const checker = path.join(root, 'getlcai/acorn-8.19.2.js');
const checkerLic = path.join(root, 'getlcai/LICENSE-acorn-8.19.2.txt');
if (!page.includes('getlcai/acorn-8.19.2.js') || !fs.existsSync(checker) || !fs.existsSync(checkerLic)) {
  console.error('the local script checker or its license is missing');
  process.exit(1);
}
if (!fs.readFileSync(checkerLic, 'utf8').includes('MIT')) {
  console.error('the script checker license note is missing');
  process.exit(1);
}
console.log('SCRIPTS OK');
