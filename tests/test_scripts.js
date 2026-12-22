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
if (!scripts.includes('getlcai/ethers-6.13.2.umd.min.js')) {
  console.error('ethers is not the local 6.13.2 file');
  process.exit(1);
}
if (!scripts.includes('getlcai/jszip-3.10.1.min.js')) {
  console.error('jszip is not the local 3.10.1 file');
  process.exit(1);
}
if (!page.includes("import('./getlcai/walletconnect-ethereum-provider-2.17.3.js')")) {
  console.error('wallet connect is not the local file');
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
const needed = [
  'getlcai/ethers-6.13.2.umd.min.js',
  'getlcai/jszip-3.10.1.min.js',
  'getlcai/walletconnect-ethereum-provider-2.17.3.js',
  'getlcai/LICENSE-ethers-6.13.2.txt',
  'getlcai/LICENSE-jszip-3.10.1.txt',
  'getlcai/LICENSE-walletconnect-ethereum-provider-2.17.3.txt'
];
for (const rel of needed) {
  if (!fs.existsSync(path.join(root, rel))) {
    console.error('missing ' + rel);
    process.exit(1);
  }
}
const ethersLic = fs.readFileSync(path.join(root, 'getlcai/LICENSE-ethers-6.13.2.txt'), 'utf8');
const zipLic = fs.readFileSync(path.join(root, 'getlcai/LICENSE-jszip-3.10.1.txt'), 'utf8');
const wcLic = fs.readFileSync(path.join(root, 'getlcai/LICENSE-walletconnect-ethereum-provider-2.17.3.txt'), 'utf8');
if (!ethersLic.includes('MIT License') || !ethersLic.includes('6.13.2')) {
  console.error('ethers license note is missing');
  process.exit(1);
}
if (!zipLic.includes('JSZip') || !zipLic.includes('MIT')) {
  console.error('jszip license note is missing');
  process.exit(1);
}
if (!wcLic.includes('Apache License')) {
  console.error('wallet connect license note is missing');
  process.exit(1);
}
console.log('SCRIPTS OK');
