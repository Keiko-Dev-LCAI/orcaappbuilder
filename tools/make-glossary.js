// Writes glossary.html and sitemap.xml from words.js, so the words are in the page itself and search engines can read them.
// Run: node tools/make-glossary.js          Check only: node tools/make-glossary.js --check
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'words.js'), 'utf8'), box);
const words = box.window.ORCAAPP_WORDS.en;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const letter = (s) => (/[a-z]/i.test(s[0]) ? s[0].toUpperCase() : '0-9');
const site = 'https://orcaappbuilder.win/';
const about = 'Plain meanings for ' + words.length + ' tech words: apps, websites, AI, crypto and Lightchain. One or two short sentences each, from A to Z.';

const groups = new Map();
words.forEach((w) => {
  if (!groups.has(letter(w[0]))) groups.set(letter(w[0]), []);
  groups.get(letter(w[0])).push(w);
});
const nav = Array.from(groups.keys()).map((l) => '<a href="#letter-' + l.toLowerCase() + '">' + l + '</a>').join('\n    ');
const list = Array.from(groups, ([l, ws]) => '  <section class="letter" id="letter-' + l.toLowerCase() + '">\n    <h2>' + l + '</h2>\n    <dl>\n'
  + ws.map((w) => '      <div class="entry" id="' + slug(w[0]) + '" data-find="' + esc([w[0]].concat(w[2]).join(' ').toLowerCase()) + '"><dt>' + esc(w[0]) + '</dt><dd>' + esc(w[1]) + '</dd></div>').join('\n')
  + '\n    </dl>\n  </section>').join('\n');
const data = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Tech words in plain English', url: site + 'glossary.html', inLanguage: 'en',
  hasDefinedTerm: words.map((w) => ({ '@type': 'DefinedTerm', name: w[0], description: w[1], url: site + 'glossary.html#' + slug(w[0]) })),
}).replace(/</g, '\\u003c');

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>Glossary: tech words in plain English, A to Z | OrcaAppBuilder</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${site}glossary.html">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png?v=2">
<meta property="og:title" content="Tech words in plain English, A to Z">
<meta property="og:description" content="${esc(about)}">
<meta property="og:url" content="${site}glossary.html">
<meta property="og:image" content="${site}og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${data}</script>
<style>
:root{color-scheme:dark;--bg:#14152C;--card:#1F2145;--line:#3A3D6B;--text:#FFFFFF;--muted:#CCCEEF;--main:#5B4BFF}
*{box-sizing:border-box}
html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--text);font:18px/1.55 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
header,main,footer{width:100%;padding:0 max(20px,4vw)}
header{padding-top:22px}
a{color:var(--muted)}
.top{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;margin-bottom:10px}
.home{display:inline-flex;align-items:center;gap:10px;min-height:44px;font-weight:700;color:var(--text);text-decoration:none}
.home img{width:36px;height:36px;border-radius:50%}
h1{font-size:clamp(28px,4vw,42px);line-height:1.15;margin:14px 0 8px}
header p{margin:0 0 18px;color:var(--muted)}
label{display:block;font-weight:700;margin-bottom:6px}
#find{width:100%;max-width:560px;font:inherit;padding:14px 16px;border-radius:12px;border:2px solid var(--main);background:var(--card);color:var(--text)}
#found{min-height:28px;margin:8px 0 0;color:var(--muted)}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 6px}
nav a{min-width:44px;min-height:44px;display:grid;place-items:center;border:1px solid var(--line);border-radius:10px;text-decoration:none;font-weight:700;padding:0 8px}
nav a:hover,nav a:focus-visible{background:var(--main);color:#fff}
h2{font-size:26px;margin:26px 0 10px;border-bottom:1px solid var(--line);padding-bottom:4px}
dl{margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr));gap:12px}
.entry{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
.entry:target{border-color:#fff}
dt{font-weight:700;font-size:20px}
dd{margin:4px 0 0;color:var(--muted)}
[hidden]{display:none!important}
.go{display:inline-block;background:var(--main);color:#fff;text-decoration:none;font-weight:700;padding:14px 20px;border-radius:12px}
footer{padding-top:34px;padding-bottom:40px}
</style>
</head>
<body>
<header>
  <div class="top"><a class="home" href="./"><img src="icon-192.png" alt="">OrcaAppBuilder</a><a class="go" href="./">Tell us your app idea</a></div>
  <h1>Glossary: tech words in plain English</h1>
  <p>${words.length} words you may meet when you make an app, use AI, or hear about crypto and Lightchain. You do not have to learn them. Look one up when you need it.</p>
  <label for="find">Find a word</label>
  <input id="find" type="search" autocomplete="off" placeholder="Type a word, like API">
  <p id="found" role="status"></p>
  <nav aria-label="Letters">
    ${nav}
  </nav>
</header>
<main>
${list}
</main>
<footer><p><a class="go" href="./">Tell us your app idea</a></p><p>A word is missing or hard to follow? Tell us on X: <a href="https://x.com/KeikoDevLCAI" target="_blank" rel="noopener">@KeikoDevLCAI</a>.</p></footer>
<script>
const box = document.getElementById('find');
const entries = Array.from(document.querySelectorAll('.entry'));
const flat = (s) => s.toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu, ' ').trim();
entries.forEach((e) => { e._name = flat(e.dataset.find); e._all = e._name + ' ' + flat(e.lastElementChild.textContent); });
function look() {
  const want = flat(box.value);
  const byName = entries.filter((e) => (' ' + e._name).includes(' ' + want));
  const hits = new Set(!want ? entries : byName.length ? byName : entries.filter((e) => e._all.includes(want)));
  entries.forEach((e) => { e.hidden = !hits.has(e); });
  document.querySelectorAll('.letter').forEach((s) => { s.hidden = !s.querySelector('.entry:not([hidden])'); });
  document.querySelector('nav').hidden = !!want;
  document.getElementById('found').textContent = !want ? '' : hits.size ? hits.size + (hits.size === 1 ? ' word' : ' words') : 'That word is not here yet. Try a shorter part of it.';
}
box.addEventListener('input', look);
look();
</script>
</body>
</html>
`;
const map = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' + site + '</loc></url>\n  <url><loc>' + site + 'glossary.html</loc></url>\n</urlset>\n';
const files = { 'glossary.html': page, 'sitemap.xml': map };
let old = 0;
for (const name of Object.keys(files)) {
  const at = path.join(root, name);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(at) || fs.readFileSync(at, 'utf8') !== files[name]) { console.error(name + ' is older than words.js. Run: node tools/make-glossary.js'); old = 1; }
  } else fs.writeFileSync(at, files[name]);
}
if (old) process.exit(1);
console.log('GLOSSARY OK ' + words.length + ' words');
