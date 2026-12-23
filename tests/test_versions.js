// The address of each script carries a mark made from its bytes. Without a new mark, people keep getting the old copy from the cache.
// node tests/test_versions.js        checks the marks in index.html
// node tests/test_versions.js write  writes them
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f));
const mark = files => crypto.createHash('sha256').update(Buffer.concat(files.map(read))).digest('hex').slice(0, 10);
let html = read('index.html').toString();
// orca-sw-register.js counts its own version, together with sw.js.
const want = {};
for (const [, name] of html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))(?:\?[^"]*)?"/g))
  if (name !== 'orca-sw-register.js') want[name] = mark(name === 'app-maker.js' ? [name, 'app-kit/kit.css', 'app-kit/kit.js'] : [name]);
let bad = 0;
for (const name in want) {
  const tag = new RegExp('((?:src|href)="' + name.replace('.', '\\.') + ')(?:\\?v=([^"]*))?"');
  const now = (html.match(tag) || [])[2];
  if (now === want[name]) continue;
  if (process.argv[2] === 'write') html = html.replace(tag, '$1?v=' + want[name] + '"');
  else { bad++; console.log('FAIL ' + name + ' has the mark ' + now + ' and needs ' + want[name]); }
}
// The starter app is a file people download, so it needs a mark as well.
const fileMark = mark(['starter/main.py']);
const card = /(id="starter-card" data-file=")([^"]*)"/;
if ((html.match(card) || [])[2] !== fileMark) {
  if (process.argv[2] === 'write') html = html.replace(card, '$1' + fileMark + '"');
  else { bad++; console.log('FAIL starter/main.py needs the mark ' + fileMark); }
}
if (process.argv[2] === 'write') fs.writeFileSync(path.join(root, 'index.html'), html);
console.log(bad ? 'VERSIONS FAILED' : 'VERSIONS OK');
process.exit(bad ? 1 : 0);
