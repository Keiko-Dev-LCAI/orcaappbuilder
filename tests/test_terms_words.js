const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18n = fs.readFileSync(path.join(root, 'i18n-ui.js'), 'utf8');
const banned = [
  'voluntary tips',
  'AI usage fees',
  'suggested tip',
  'Tips keep it running',
  'By building or tipping',
  'Tip in KEIKO',
  'propinas voluntarias',
  'tarifas de uso de IA',
  'tip sukarela',
  'biaya penggunaan AI'
];
for (const phrase of banned) {
  if (page.includes(phrase) || i18n.includes(phrase)) {
    console.error('old fee claim still in the terms');
    process.exit(1);
  }
}
if (!page.includes('Building on this page is free. No tips are taken. OrcaLearn is a separate paid app.')) {
  console.error('the page terms do not say what is true');
  process.exit(1);
}
if (/onclick="send(?:Custom)?(?:Keiko)?Tip/.test(page)) {
  console.error('the page still offers a tip button');
  process.exit(1);
}
const langs = ['en', 'es', 'fr', 'pt', 'de', 'ja', 'zh', 'id'];
for (const lang of langs) {
  const start = i18n.indexOf('\n  ' + lang + ': {');
  const next = langs.map(function (name) { return i18n.indexOf('\n  ' + name + ': {', start + 4); }).filter(function (at) { return at > start; });
  const end = next.length ? Math.min.apply(null, next) : i18n.length;
  const block = i18n.slice(start, end);
  if (!block.includes('terms_s3_body: "') || !block.includes('OrcaLearn') || !block.includes('terms_s8_body: "') || !block.includes('tip_jar_sub: "')) {
    console.error('a language is missing the free-building sentence');
    process.exit(1);
  }
}
console.log('TERMS WORDS OK');
