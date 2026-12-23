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
if (!scripts.includes('getlcai/jszip-3.10.1.min.js')) {
  console.error('jszip is not the local 3.10.1 file');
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
const zip = path.join(root, 'getlcai/jszip-3.10.1.min.js');
const zipLic = path.join(root, 'getlcai/LICENSE-jszip-3.10.1.txt');
if (!fs.existsSync(zip) || !fs.existsSync(zipLic)) {
  console.error('the local zip file or its license is missing');
  process.exit(1);
}
const note = fs.readFileSync(zipLic, 'utf8');
if (!note.includes('JSZip') || !note.includes('MIT')) {
  console.error('jszip license note is missing');
  process.exit(1);
}
console.log('SCRIPTS OK');
