const fs = require('fs');
const path = require('path');
const vm = require('vm');
const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function grab(name) {
  const marker = 'function ' + name + '(';
  const start = page.indexOf(marker);
  if (start < 0) throw new Error('missing ' + name);
  const rest = page.slice(start);
  const next = rest.slice(marker.length).search(/\nfunction |\n\/\/ /);
  if (next < 0) throw new Error('no end for ' + name);
  return rest.slice(0, marker.length + next);
}

const ctx = { URL: URL };
vm.createContext(ctx);
vm.runInContext(grab('escapeHtml') + '\n' + grab('safeHttpUrl') + '\n' + grab('escHtml'), ctx);

const sample = '<a href="javascript:alert(1)">&\'"';
const out = ctx.escapeHtml(sample);
if (out.includes('<') || out.includes('>') || out.includes('"') || out.includes("'")) {
  console.error('outside text still contains a raw character');
  process.exit(1);
}
if (!out.includes('&lt;') || !out.includes('&amp;') || !out.includes('&quot;') || !out.includes('&#39;')) {
  console.error('outside text was not encoded');
  process.exit(1);
}
if (ctx.escapeHtml(null) !== '' || ctx.escHtml(undefined) !== '') {
  console.error('empty outside text was not handled');
  process.exit(1);
}
if (ctx.safeHttpUrl('javascript:alert(1)') !== '' || ctx.safeHttpUrl('data:text/html,hi') !== '') {
  console.error('a non-http link was kept');
  process.exit(1);
}
if (ctx.safeHttpUrl('https://example.com/a?b=1') !== 'https://example.com/a?b=1') {
  console.error('an https link was changed');
  process.exit(1);
}
if (!page.includes('data-act="open-project"') || !page.includes("setAttribute('data-act', 'select-template')")) {
  console.error('outside actions are not data attributes');
  process.exit(1);
}
if (page.includes('onclick="openProject(') || page.includes('onclick="deleteProject(') || page.includes('onchange="toggleFixStep')) {
  console.error('an outside id is still inside an inline handler');
  process.exit(1);
}
if (!page.includes("addEventListener('click'") || !page.includes('}, true);')) {
  console.error('the click listener is missing');
  process.exit(1);
}
if (page.includes('typeCls[l.type]')) {
  console.error('a saved link type still becomes a class');
  process.exit(1);
}
if (!page.includes("String(s.num) === String(stepNum)")) {
  console.error('a step number from a data attribute is not compared as text');
  process.exit(1);
}
console.log('OUTSIDE TEXT OK');
