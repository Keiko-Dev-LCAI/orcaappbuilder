const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
execFileSync(process.execPath, [path.join(root, 'tools', 'make-glossary.js'), '--check'], { stdio: 'inherit' });
const box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'words.js'), 'utf8'), box);
const names = new Set();
const forms = new Set();
const ids = new Set();
box.window.ORCAAPP_WORDS.en.forEach(function (w) {
  const id = w[0].toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (names.has(w[0]) || ids.has(id)) throw new Error('listed twice: ' + w[0]);
  names.add(w[0]);
  ids.add(id);
  if (!w[1] || w[1].length > 230) throw new Error('meaning is missing or too long: ' + w[0]);
  w[2].forEach(function (f) {
    if (forms.has(f.toLowerCase())) throw new Error('two meanings for: ' + f);
    forms.add(f.toLowerCase());
  });
});
console.log('WORDS OK');
