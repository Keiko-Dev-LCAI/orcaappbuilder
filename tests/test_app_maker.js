// The parts of the app maker that do not need a browser. The full check is tests/browser/app-maker.js.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const maker = fs.readFileSync(path.join(root, 'app-maker.js'), 'utf8');
const policy = page.match(/connect-src ([^;]+);/)[1].split(' ');
const hosts = maker.match(/hosts: \[[^\]]+\]/g).join().match(/https:\/\/[^']+/g);
hosts.forEach(function (h) { if (!policy.includes(h)) throw new Error('the page policy does not allow ' + h + ', so the preview cannot use it'); });
const kit = fs.readFileSync(path.join(root, 'app-kit/kit.js'), 'utf8');
(kit.match(/https:\/\/[a-z.-]+(?=\/)/g) || []).forEach(function (h) { if (!hosts.includes(h)) throw new Error('the kit uses ' + h + ', and app-maker.js does not list it'); });
new vm.Script(kit);
new vm.Script(maker);
if (/<\/script/i.test(kit)) throw new Error('the kit would end its own script tag');
if (!/sandbox="allow-scripts allow-forms allow-modals allow-downloads"/.test(page) || /allow-same-origin/.test(page + maker)) throw new Error('a made app must run in a sealed frame');
console.log('APP MAKER OK');
