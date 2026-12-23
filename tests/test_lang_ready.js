const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const store = { orcaapp_lang: 'es' };
const sandbox = {
  localStorage: {
    getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
    setItem(key, value) { store[key] = String(value); },
  },
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'i18n-ui.js'), 'utf8'), sandbox, { filename: 'i18n-ui.js' });

function fail(message) {
  console.error(message);
  process.exit(1);
}

const codes = ['en', 'es', 'fr', 'pt', 'de', 'ja', 'zh', 'id'];
if (!sandbox.langReady('en')) fail('english is not offered');
codes.forEach(function (code) {
  if (code !== 'en' && sandbox.langReady(code)) fail('an unfinished language is offered');
});
if (sandbox.currentLang() !== 'en') fail('a saved language that is not offered stayed on');
if (store.orcaapp_lang !== 'en') fail('the saved language was not reset');
if (sandbox.ORCAAPP_I18N.en.proj_import_cancel !== 'Cancel') fail('cancel has no words');

const used = new Set();
const sources = [
  fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
  fs.readFileSync(path.join(root, 'i18n-ui.js'), 'utf8'),
];
sources.forEach(function (src) {
  const call = /\bt\(\s*'([A-Za-z0-9_]+)'/g;
  const set = /set(?:Ph|HTML)?\(\s*'[^']+'\s*,\s*'([A-Za-z0-9_]+)'/g;
  let match;
  while ((match = call.exec(src))) used.add(match[1]);
  while ((match = set.exec(src))) used.add(match[1]);
});
if (!used.size) fail('no keys were read from the page');

const english = sandbox.ORCAAPP_I18N.en;
used.forEach(function (key) {
  const value = english[key];
  if (typeof value !== 'string' || !value.trim() || value.trim() === key) {
    fail('a key on the page has no english words');
  }
});

const ready = { code: 'ready' };
Object.keys(english).forEach(function (key) {
  ready[key] = 'texto-' + key;
});
sandbox.ORCAAPP_I18N.ready = ready;
if (!sandbox.langReady('ready')) fail('a complete language was refused');
const missing = Object.assign({}, ready);
delete missing.proj_import_cancel;
sandbox.ORCAAPP_I18N.missing = missing;
if (sandbox.langReady('missing')) fail('a language missing a used key was offered');
const blank = Object.assign({}, ready);
blank.proj_import_cancel = '   ';
sandbox.ORCAAPP_I18N.blank = blank;
if (sandbox.langReady('blank')) fail('a blank used key was offered');

console.log('LANG READY OK');
