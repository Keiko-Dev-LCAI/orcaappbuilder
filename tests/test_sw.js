const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const reg = fs.readFileSync(path.join(root, 'orca-sw-register.js'), 'utf8');
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function version(text) {
  const m = text.match(/ORCA_SW_VERSION = '(\d+)'/);
  if (!m) throw new Error('missing version');
  return m[1];
}
const swVersion = version(sw);
const regVersion = version(reg);
if (swVersion !== regVersion) {
  console.error('version mismatch');
  process.exit(1);
}
if (!page.includes('orca-sw-register.js?v=' + swVersion)) {
  console.error('page query does not use the same build number');
  process.exit(1);
}
if (sw.includes('PRECACHE')) {
  console.error('a precache list is still present');
  process.exit(1);
}
const afterHtml = sw.split('if (isHtmlRequest(url))')[1];
if (!afterHtml) {
  console.error('html requests are not handled on their own');
  process.exit(1);
}
const htmlBranch = afterHtml.split('e.respondWith(')[0];
if (htmlBranch.includes('caches')) {
  console.error('html requests still touch the cache');
  process.exit(1);
}
if (!afterHtml.includes('e.respondWith(fetch(e.request));')) {
  console.error('html is not loaded from the network only');
  process.exit(1);
}
const htmlRespond = afterHtml.indexOf('e.respondWith(fetch(e.request))');
const assetMatch = afterHtml.indexOf('caches.match(e.request)');
if (htmlRespond < 0 || assetMatch < htmlRespond) {
  console.error('a failed asset fetch has no saved copy after the html load');
  process.exit(1);
}
console.log('SW OK');
