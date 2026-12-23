// The small app maker: the AI writes one page, this file puts it together with app-kit, tries it out, and says what it found.
// The made page always runs in a sealed frame. It cannot reach this page, its storage, or the internet beyond the free
// information services the kit uses.
const AppMaker = (function () {
  // Which outside address each live part of the kit needs, and who to thank for it.
  const LIVE = {
    weather: { hosts: ['https://geocoding-api.open-meteo.com', 'https://api.open-meteo.com'], credit: ['Weather by Open-Meteo.com', 'https://open-meteo.com/'] },
    rates: { hosts: ['https://api.frankfurter.dev'], credit: ['Rates by Frankfurter', 'https://frankfurter.dev/'] },
    books: { hosts: ['https://openlibrary.org'], credit: ['Books by Open Library', 'https://openlibrary.org/'] },
    lookUp: { hosts: ['https://en.wikipedia.org'], credit: ['Text from Wikipedia, CC BY-SA', 'https://en.wikipedia.org/'] },
    quakes: { hosts: ['https://earthquake.usgs.gov'], credit: ['Earthquakes by USGS', 'https://earthquake.usgs.gov/'] },
  };
  // The kit is fetched with the same mark as this file, so an old copy in a cache is never mixed with a new one.
  const mark = (typeof document !== 'undefined' && document.currentScript && new URL(document.currentScript.src).search) || '';
  let kitFiles = null;
  async function kit() {
    if (!kitFiles) {
      const got = await Promise.all(['app-kit/kit.css', 'app-kit/kit.js'].map(async function (name) {
        const res = await fetch(name + mark);
        if (!res.ok) throw new Error('A part of the app maker did not load. Check your internet connection and try again.');
        return res.text();
      }));
      kitFiles = { css: got[0], js: got[1] };
    }
    return kitFiles;
  }

  // What the AI sent, as title, page and script. Problems are in words the AI can act on.
  function read(reply) {
    const cannot = reply.match(/^\W*CANNOT:\s*(.+)/m);
    if (cannot && !/<main[\s>]/i.test(reply)) return { cannot: cannot[1].trim().slice(0, 300) };
    const problems = [];
    if (!/<main[\s>][\s\S]*<\/main>/i.test(reply) || !/<script[\s>][\s\S]*<\/script>/i.test(reply)) {
      return { problems: ['The page stopped before its end, or main or script is missing. Write it again, shorter.'] };
    }
    const doc = new DOMParser().parseFromString(reply.slice(reply.search(/<(?:!doctype|html|head|title|main)[\s>]/i)), 'text/html');
    const main = doc.querySelector('main');
    const code = Array.from(doc.querySelectorAll('script')).map(function (s) { return s.textContent; }).join('\n').trim();
    if (doc.querySelector('script[src],link[href],iframe,object,embed,[src^="http"],form[action]')) problems.push('Outside files, frames and form addresses are not allowed. Take them out.');
    doc.querySelectorAll('script,style,link,iframe,object,embed,meta,base').forEach(function (n) { n.remove(); });
    main.querySelectorAll('*').forEach(function (n) {
      Array.from(n.attributes).forEach(function (a) {
        if (/^on/i.test(a.name)) problems.push('Use addEventListener in the script. The ' + a.name + ' attribute is not allowed.');
        if (/^on/i.test(a.name) || /^\s*(?:javascript|https?):/i.test(a.value) && a.name !== 'href' || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
      });
    });
    const title = (doc.title || (main.querySelector('h1') || {}).textContent || 'My app').trim().slice(0, 60);
    return { title: title, main: main.innerHTML.trim(), code: code, problems: Array.from(new Set(problems)) };
  }

  // A loop that never ends would freeze the visitor's whole tab. For the try-out and the preview, every loop gets a
  // watch that stops it after two seconds without a break. The app a person downloads does not hold this.
  function parse(code) {
    try { return window.acorn.parse(code, { ecmaVersion: 'latest' }); } catch (e) { return window.acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); }
  }
  function watched(code) {
    const marks = [];
    (function walk(node) {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (/^(?:For|ForIn|ForOf|While|DoWhile)Statement$/.test(node.type)) {
        if (node.body.type === 'BlockStatement') marks.push([node.body.start + 1, '__loop();']);
        else marks.push([node.body.start, '{__loop();'], [node.body.end, '}']);
      }
      Object.keys(node).forEach(function (k) { if (k !== 'type') walk(node[k]); });
    })(parse(code));
    return marks.sort(function (a, b) { return b[0] - a[0]; }).reduce(function (text, m) { return text.slice(0, m[0]) + m[1] + text.slice(m[0]); }, code);
  }
  const WATCH = 'const __loop=(function(){let from=performance.now(),n=0;setInterval(function(){from=performance.now()},200);return function(){if(++n%500===0&&performance.now()-from>2000)throw new Error("a loop that never ends")}})();';

  const inScript = function (text) { return text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'); };
  function build(parts, files, id, first) {
    const used = Object.keys(LIVE).filter(function (name) { return new RegExp('\\bkit\\s*\\.\\s*' + name + '\\s*\\(').test(parts.code); });
    const hosts = used.flatMap(function (name) { return LIVE[name].hosts; });
    const keeps = /\bkit\s*\.\s*save\s*\(/.test(parts.code);
    const credits = used.map(function (name) { return '<p><a href="' + LIVE[name].credit[1] + '" target="_blank" rel="noopener">' + LIVE[name].credit[0] + '</a></p>'; }).join('');
    return '<!DOCTYPE html>\n<html lang="en" data-app="' + id + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
      + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; connect-src ' + (hosts.join(' ') || "'none'") + '; base-uri \'none\'; form-action \'none\'">\n'
      + '<title>' + escapeHtml(parts.title) + '</title>\n<style>\n' + files.css + '</style>\n' + (first ? '<script>' + inScript(first) + '</script>\n' : '')
      + '<script>\n' + inScript(files.js) + '</script>\n</head>\n<body>\n<main>\n' + parts.main + '\n</main>\n'
      + '<footer class="kit-foot"' + (keeps ? ' data-keeps' : '') + '>' + credits + '</footer>\n<script type="module">\n' + inScript(parts.code) + '\n</script>\n</body>\n</html>\n';
  }

  // Runs inside the sealed frame, before anything else on the page. Uses the page the way a careful person would.
  function tryOut(tag, seed, offline, ROOT) {
    const store = Object.assign({}, seed);
    let best = JSON.stringify(store);
    const bag = {
      getItem: function (k) { return k in store ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); const now = JSON.stringify(store); if (now.length >= best.length) best = now; },
      removeItem: function (k) { delete store[k]; }, clear: function () { Object.keys(store).forEach(function (k) { delete store[k]; }); },
      key: function (i) { return Object.keys(store)[i] || null; }, get length() { return Object.keys(store).length; },
    };
    ['localStorage', 'sessionStorage'].forEach(function (n) { Object.defineProperty(window, n, { value: bag }); });
    const out = { errors: [], blocked: [], popups: [], wide: [], dead: [], pressed: 0, typed: false, markup: false, empty: false, unnamed: 0, lives: 0, guessed: [], refused: [], once: [], daily: [], garbled: [], swept: [] };
    const note = function (list, text) { if (list.length < 6 && !list.includes(text)) list.push(text); };
    let doing = 'opening the page';
    addEventListener('error', function (e) { note(out.errors, (e.message || 'error') + ' while ' + doing); });
    addEventListener('unhandledrejection', function (e) { setTimeout(function () { if (!e.defaultPrevented) note(out.errors, String((e.reason && e.reason.message) || e.reason) + ' while ' + doing); }); });
    addEventListener('securitypolicyviolation', function (e) { note(out.blocked, e.blockedURI + ' (' + e.effectiveDirective + ')'); });
    // The browser itself refuses 2.5 when a box has step 0.1 but starts at 0.01. The person only sees that nothing is added.
    addEventListener('invalid', function (e) { if (e.target.validity.stepMismatch) note(out.refused, e.target.value); }, true);
    // Things a button can do that do not change the page: a message, printing, a download, a file picker, a copy.
    let acted = false;
    const act = function (value) { return function () { acted = true; return value; }; };
    window.alert = function () { acted = true; note(out.popups, 'alert'); };
    window.confirm = function () { acted = true; note(out.popups, 'confirm'); return true; };
    window.prompt = function () { acted = true; note(out.popups, 'prompt'); return 'Maple'; };
    window.print = act();
    window.open = act(null);
    HTMLAnchorElement.prototype.click = act();
    HTMLInputElement.prototype.showPicker = act();
    const press0 = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () { if (this.type === 'file') acted = true; else press0.call(this); };
    ['clipboard', 'share', 'vibrate'].forEach(function (n) { Object.defineProperty(navigator, n, { value: n === 'clipboard' ? { writeText: act(Promise.resolve()), write: act(Promise.resolve()) } : act(Promise.resolve()) }); });
    // The information services are played here, so the try-out does not depend on them.
    const days = Array.from({ length: 7 }, function (_, i) {      // real days from today on, so "this weekend" finds one
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    });
    const seven = function (v) { return days.map(function () { return v; }); };
    window.fetch = async function (url) {
      out.lives++;
      const u = String(url);
      // Nobody has typed anything yet, so whatever is looked up now was made up by the page.
      const wanted = doing === 'opening the page' && /[?&](?:name|q|titles|search|gsrsearch)=([^&]+)|\/summary\/([^?]+)/.exec(u);
      if (wanted) note(out.guessed, decodeURIComponent((wanted[1] || wanted[2]).replace(/\+/g, ' ')));
      await new Promise(function (r) { setTimeout(r, 5); });
      if (offline) throw new TypeError('Failed to fetch');
      const say = function (body) { return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }); };
      if (u.includes('geocoding-api')) return say({ results: [{ name: 'Mapleton', latitude: 44, longitude: -93, country_code: 'US', country: 'United States', admin1: 'Minnesota' }] });
      if (u.includes('open-meteo')) return say({ current: { temperature_2m: 41.3, apparent_temperature: 35.8, relative_humidity_2m: 62, weather_code: 63, wind_speed_10m: 9.4 }, hourly: { temperature_2m: Array(168).fill(29.4) }, daily: { time: days, weather_code: seven(63), temperature_2m_max: seven(47.2), temperature_2m_min: seven(33.1), precipitation_probability_max: seven(70), sunrise: days.map(function (d) { return d + 'T06:44'; }), sunset: days.map(function (d) { return d + 'T18:03'; }) } });
      if (u.includes('frankfurter')) return say({ amount: 1, base: 'USD', date: '2027-03-01', rates: { EUR: 0.93, GBP: 0.79, JPY: 161.7, CAD: 1.41, MXN: 18.2, AUD: 1.53, CHF: 0.88, INR: 85.1 } });
      if (u.includes('openlibrary')) return say({ docs: [{ title: 'The Maple Road', author_name: ['A. Writer'], first_publish_year: 1951 }] });
      if (u.includes('wikipedia')) return say({ title: 'Maple', extract: 'Maple is a kind of tree.', content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Maple' } } });
      if (u.includes('usgs')) return say({ features: [{ properties: { place: '9 km W of Mapleton', mag: 3.1, time: 1798000000000 } }] });
      throw new TypeError('Failed to fetch');
    };
    // A form without a script behind it would load another page in this frame, and nothing more could be seen.
    // Sending to an address of its own counts as doing something. Loading the same page again does not.
    addEventListener('submit', function (e) { if (e.defaultPrevented) return; e.preventDefault(); if (e.target.getAttribute('action')) acted = true; });
    const rest = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const seen = function (n) { return n.checkVisibility() && n.getClientRects().length > 0; };
    const name = function (b) { return (b.textContent || b.getAttribute('aria-label') || b.value || 'a button without words').trim().replace(/\s+/g, ' ').slice(0, 40); };
    const fields = function () { return Array.from(document.querySelectorAll(ROOT + ' input,' + ROOT + ' select,' + ROOT + ' textarea')).filter(function (n) { return seen(n) && !n.disabled && !n.readOnly && n.type !== 'file'; }); };
    const buttons = function () { return Array.from(document.querySelectorAll(ROOT + ' button,' + ROOT + ' input[type=submit],' + ROOT + ' input[type=button],.kit-veil button')).filter(function (n) { return seen(n) && !n.disabled; }); };
    const wide = new Set();
    const measure = function () {
      if (document.documentElement.scrollWidth <= innerWidth + 1) return;
      Array.from(document.querySelectorAll(ROOT + ' *')).filter(function (n) { return seen(n) && n.getBoundingClientRect().right > innerWidth + 1 && !n.closest('.table'); }).slice(-1).forEach(function (n) {
        if (wide.has(n.tagName + n.className)) return;
        wide.add(n.tagName + n.className);
        note(out.wide, n.tagName.toLowerCase() + ' "' + (n.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"');
      });
      if (!out.wide.length) out.wide.push('the page');
    };
    let count = 0;
    const fill = function (n) {
      const set = function (v) { n.value = v; };
      if (n.type === 'checkbox' || n.type === 'radio') return;
      if (n.tagName === 'SELECT') { if (n.options.length > 1) n.selectedIndex = 1 + (count % (n.options.length - 1)); }
      else if (n.type === 'number' || n.type === 'range') { const low = n.min === '' ? 1 : Number(n.min); const high = n.max === '' ? low + 11 : Number(n.max); const part = [n.step, n.min].some(function (v) { return v !== '' && !Number.isInteger(Number(v)); }); set(String(Math.min(high, Math.floor(low) + 2 + (count % 3) + (part ? 0.5 : 0)))); }
      else if (n.type === 'date') set(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10));
      else if (n.type === 'time') set('08:30');
      else if (n.type === 'month') set('2027-03');
      else if (n.type === 'color') set('#336699');
      else if (n.type === 'email') set('maple@example.com');
      else if (n.type === 'url') set('https://example.com');
      else if (n.type === 'tel') set('555-0100');
      else if (n.tagName === 'TEXTAREA') set('Maple <i data-try>one</i>\nBirch\nCedar');
      else set(n.placeholder && /^[A-Z]{3}$/.test(n.placeholder.trim()) ? 'USD' : 'Maple <i data-try>' + (++count) + '</i>');
      n.dispatchEvent(new Event('input', { bubbles: true }));
      n.dispatchEvent(new Event('change', { bubbles: true }));
    };
    async function press(b) {
      let moved = false;
      const before = JSON.stringify(store) + fields().map(function (n) { return n.value + n.checked; }).join();
      const eye = new MutationObserver(function () { moved = true; });
      eye.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
      const had = out.lives;
      acted = false;
      doing = 'pressing "' + name(b) + '"';
      b.click();
      out.pressed++;
      await rest(out.lives > had ? 60 : 25);
      for (let i = 0; i < 3 && document.querySelector('.kit-veil button'); i++) { document.querySelector('.kit-veil button').click(); await rest(20); }
      eye.disconnect();
      measure();
      if (document.querySelector(ROOT + ' [data-try]')) out.markup = true;
      const words = document.querySelector(ROOT).innerText;
      if (/Maple/.test(words)) out.typed = true;
      // What a script shows when it puts the wrong kind of thing on the page.
      const junk = words.match(/\[object \w+\]|\bundefined\b|\bNaN\b|Invalid Date/);
      if (junk) note(out.garbled, junk[0]);
      return moved || acted || before !== JSON.stringify(store) + fields().map(function (n) { return n.value + n.checked; }).join();
    }
    async function go() {
      await rest(250);
      const main = document.querySelector(ROOT);
      out.empty = main.innerText.trim().length < 20;
      out.shown = main.innerText + ' ' + fields().map(function (n) { return n.value; }).join(' ');
      out.unnamed = fields().filter(function (n) { return !Array.from(n.labels).some(function (l) { return l.textContent.trim(); }) && !n.getAttribute('aria-label') && !n.getAttribute('aria-labelledby'); }).length;
      measure();
      const works = new Map();
      const growers = new Set();
      const tryAll = async function (ready) {
        for (let i = 0; i < 24; i++) {
          const done = tryAll.done;
          const b = buttons().find(function (x) { return !done.has(name(x)); });
          if (!b) return;
          done.add(name(b));
          if (ready) fields().forEach(fill);
          const label = name(b);
          const shown = document.querySelector(ROOT).innerText.length;
          const kept = JSON.stringify(store).length;
          if (await press(b)) works.set(label, true);
          else if (!works.has(label)) works.set(label, false);
          const now = JSON.stringify(store).length;
          if (now > kept || (now === 2 && document.querySelector(ROOT).innerText.length > shown)) growers.add(label);
        }
      };
      tryAll.done = new Set();
      await tryAll(false);                                    // someone who presses first and types later
      for (let round = 0; round < 3; round++) {
        tryAll.done = new Set();
        await tryAll(true);
        for (const tick of fields().filter(function (n) { return n.type === 'checkbox' || n.type === 'radio'; }).slice(0, 6)) if (tick.isConnected) await press(tick);
      }
      // A button like "Clear all" does nothing on an empty list. Put entries in, then give each quiet button one more turn.
      for (const quiet of Array.from(works).filter(function (w) { return !w[1]; }).map(function (w) { return w[0]; }).slice(0, 6)) {
        for (const adder of Array.from(growers).slice(0, 3)) {
          fields().forEach(fill);
          const a = buttons().find(function (x) { return name(x) === adder; });
          if (a) await press(a);
        }
        const again = buttons().find(function (x) { return name(x) === quiet; });
        if (again && await press(again)) works.set(quiet, true);
      }
      // The same press twice, with the same things typed in. When only the first one counts, that is worth knowing.
      for (const label of Array.from(growers).slice(0, 4)) {
        const find = function () { return buttons().find(function (x) { return name(x) === label; }); };
        if (!find()) continue;
        fields().forEach(fill);
        const typed = fields().map(function (n) { return [n, n.value]; });
        const none = JSON.stringify(store).length;
        await press(find());
        typed.forEach(function (t) { t[0].value = t[1]; t[0].dispatchEvent(new Event('input', { bubbles: true })); });
        document.querySelectorAll('.kit-say').forEach(function (n) { n.textContent = ''; });
        const kept = JSON.stringify(store);
        if (!find()) continue;
        await press(find());
        const said = Array.from(document.querySelectorAll('.kit-say')).map(function (n) { return n.textContent.trim(); }).join(' ');
        // Two entries that look the same: taking one away must leave the other.
        const one = kept.length;
        const two = JSON.stringify(store).length;
        if (one > none && two > one) {
          const rows = buttons().map(name);
          for (const x of Array.from(new Set(rows)).filter(function (x) { return x !== label && rows.indexOf(x) !== rows.lastIndexOf(x); }).slice(0, 3)) {
            const all = buttons().filter(function (b) { return name(b) === x; });
            const had = JSON.stringify(store).length;
            await press(all[all.length - 1]);
            const left = JSON.stringify(store).length;
            if (left < had - (two - one) * 1.5) note(out.swept, x);
            if (left < had) break;
          }
        }
        if (said && kept === JSON.stringify(store)) note(typed.length ? out.once : out.daily, 'Pressing "' + label + '" a second time with the same entry adds nothing. The app says: "' + said.replace(/<\/?i[^>]*>/g, '').slice(0, 160) + '"');
      }
      out.dead = Array.from(works).filter(function (w) { return !w[1]; }).map(function (w) { return w[0]; }).slice(0, 6);
      out.kept = JSON.parse(best);
    }
    addEventListener('load', function () {
      go().catch(function (e) { note(out.errors, 'the try-out stopped: ' + e.message); }).then(function () { parent.postMessage({ tryOut: tag, out: out }, '*'); });
    });
  }

  // page(script) gives the page's text with the try-out script put in front.
  function runFrame(page, seed, offline, root) {
    return new Promise(function (done) {
      const tag = crypto.randomUUID();
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts allow-forms');
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.style.cssText = 'position:fixed;left:-2000px;top:0;width:320px;height:640px;border:0;pointer-events:none';
      let timer = 0;
      const end = function (out) { clearTimeout(timer); removeEventListener('message', hear); frame.remove(); done(out); };
      const hear = function (e) { if (e.source === frame.contentWindow && e.data && e.data.tryOut === tag) end(e.data.out); };
      timer = setTimeout(function () { end(null); }, 30000);
      addEventListener('message', hear);
      frame.srcdoc = page(WATCH + '(' + tryOut + ')(' + JSON.stringify(tag) + ',' + JSON.stringify(seed || {}) + ',' + !!offline + ',' + JSON.stringify(root) + ')');
      document.body.append(frame);
    });
  }
  function runOnce(parts, files, seed, offline) {
    const ready = Object.assign({}, parts, { code: watched(parts.code) });
    return runFrame(function (first) { return build(ready, files, 'try', first); }, seed, offline, 'main');
  }

  // Any one-file page, before it is online. It runs here in the visitor's own browser and is sent nowhere.
  // Gives { found: what to fix, unsure: what this check could not see }, in words for its owner.
  async function checkFile(html) {
    await loadAcorn();
    const found = [];
    const unsure = [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (!/<[a-z!][^>]*>/i.test(html)) return { found: ['This file is not a web page. Pick the file that ends in .html.'], unsure: unsure };
    const outside = Array.from(doc.querySelectorAll('script[src],link[rel~=stylesheet][href],img[src],iframe[src]')).map(function (n) { return n.getAttribute('src') || n.getAttribute('href'); }).filter(function (a) { return !/^(?:data|blob):/i.test(a); });
    if (outside.length) unsure.push('This page uses ' + (outside.length === 1 ? 'another file' : outside.length + ' other files') + ' (' + outside.slice(0, 3).join(', ') + '). They were not loaded here, so some things below may only be about that. Check the web address again once the page is online.');
    if (!doc.title.trim()) found.push('The page has no title. The title is the name people see on the browser tab and when you share the link.');
    if (!doc.querySelector('meta[name=viewport]')) found.push('The page is not set up for phones, so it shows up tiny there. Put this line inside the head part: <meta name="viewport" content="width=device-width, initial-scale=1">');
    const typing = findScriptProblems(html);
    typing.forEach(function (p) { found.push('There is a typing mistake in a script, so the script does not run. ' + p.where + ': ' + p.detail); });
    if (typing.length) return { found: found, unsure: unsure };
    // Same page, with a watch in every loop. Scripts of other kinds and from other files stay as they are.
    const safe = html.replace(/(<script\b(?![^>]*\ssrc\s*=)[^>]*>)([\s\S]*?)(<\/script>)/gi, function (all, open, code, close) {
      try { return open + watched(code) + close; } catch (e) { return all; }
    });
    const page = function (first) {
      const at = safe.search(/<head[^>]*>/i);
      const cut = at < 0 ? (safe.match(/^\s*<!doctype[^>]*>/i) || [''])[0].length : at + safe.slice(at).match(/<head[^>]*>/i)[0].length;
      return safe.slice(0, cut) + '<script>' + inScript(first) + '</script>' + safe.slice(cut);
    };
    const one = await runFrame(page, {}, false, 'body');
    if (!one) return { found: found.concat('The page froze while it was being used. There may be a loop that never ends.'), unsure: unsure };
    if (one.empty) (outside.length ? unsure : found).push('The page opens almost empty.');
    one.errors.forEach(function (x) { (outside.length ? unsure : found).push('A script stopped with a mistake: ' + x + '.'); });
    if (one.wide.length) (outside.length ? unsure : found).push('It is too wide for a small phone. People have to slide sideways to see: ' + one.wide.join(', ') + '.');
    if (one.dead.length) (outside.length ? unsure : found).push('Nothing happens after pressing: ' + one.dead.join(', ') + '.');
    if (one.refused.length) found.push('A number box does not take ' + one.refused.join(' or ') + ', though it takes parts of a number. Write step="any" in that box.');
    if (one.markup) found.push('What a visitor types is treated as page code. If other people see it, a stranger could run a script on their screen. In the script, put typed words in with textContent, not innerHTML.');
    if (one.garbled.length) found.push('The page shows "' + one.garbled.join('" and "') + '" where people should read words or numbers.');
    if (one.unnamed) found.push((one.unnamed === 1 ? 'One box has' : one.unnamed + ' boxes have') + ' no label. People who listen to the page cannot tell what to type there.');
    if (Object.keys(one.kept || {}).length) {
      const two = await runFrame(page, one.kept, false, 'body');
      if (!two) found.push('The page froze when it was opened again with saved entries.');
      else {
        two.errors.filter(function (x) { return !one.errors.includes(x); }).forEach(function (x) { found.push('A script stopped with a mistake when the page was opened again: ' + x + '.'); });
        if (one.typed && /Maple/.test(JSON.stringify(one.kept)) && !/Maple/.test(two.shown || '')) found.push('Entries are saved, but they do not show after the page is closed and opened again.');
      }
    }
    if (one.lives) unsure.push('This page gets information from the internet. That part was played here, not really tried.');
    return { found: found, unsure: unsure, pressed: one.pressed, partly: outside.length > 0 };
  }

  // Everything that can be found out by using the page. Each fault is one sentence for the AI, and stops the hand-over.
  async function check(parts, idea) {
    if (!parts.main) return parts.problems;
    const faults = parts.problems.slice();
    await loadAcorn();
    findScriptProblems('<script type="module">' + parts.code + '<\/script>').forEach(function (p) { faults.push('The script has a typing mistake. ' + p.where + ': ' + p.detail); });
    if (/\bkit\s*\.\s*load\s*\(/.test(parts.code) && !/\bkit\s*\.\s*save\s*\(/.test(parts.code)) faults.push('Entries are loaded but never saved. Call kit.save after every change.');
    // Both of these give the wrong day in the evening or the wrong weekday, depending on where a person lives.
    if (/\.toISOString\s*\(|new\s+Date\s*\(\s*[^)\s][^)]*\)\s*\.\s*get(Day|Date|Month|FullYear)\b/.test(parts.code)) faults.push('Days are worked out with Date, which gives the wrong day in some places on earth. Use kit.today, kit.addDays, kit.weekday and kit.niceDay.');
    if (faults.length) return faults;
    const files = await kit();
    const one = await runOnce(parts, files, {}, false);
    if (!one) return ['The page froze while it was being used. Look for a loop that never ends.'];
    one.errors.forEach(function (x) { faults.push('Script error: ' + x + '.'); });
    one.blocked.forEach(function (x) { faults.push('The page tried to reach ' + x + ', which is not allowed.'); });
    one.popups.forEach(function (x) { faults.push('It uses ' + x + '. Use kit.say or kit.ask.'); });
    if (one.empty) faults.push('The page opens almost empty. Say what the app does and what to do first.');
    if (one.wide.length) faults.push('Too wide for a phone: ' + one.wide.join(', ') + '. Use class row or grid, or put a table inside a div with class table.');
    if (one.dead.length) faults.push('Nothing happens after pressing: ' + one.dead.join(', ') + '.');
    if (one.refused.length) faults.push('A number box does not take ' + one.refused.join(' or ') + '. Use step="any".');
    if (one.markup) faults.push('What a person types is read as page code. Use kit.make or textContent.');
    one.guessed.filter(function (x) { return !String(idea || '').toLowerCase().includes(x.toLowerCase().split(/[\s,_]/)[0]); }).forEach(function (x) {
      faults.push('It looks up "' + x + '" before the person typed anything. Only the person knows what to look up. Let them type it, keep it with kit.save, and look up nothing until then.');
    });
    if (one.unnamed) faults.push(one.unnamed + ' input(s) have no label.');
    if (one.swept.length) faults.push('Pressing "' + one.swept.join('" or "') + '" on one line also takes away other lines that look the same. Take away only that one entry, by its place in the list.');
    if (one.garbled.length) faults.push('The page shows "' + one.garbled.join('" and "') + '" where a person should read words or numbers. Give kit.make its parts one after the other with commas. Never join parts with +.');
    parts.once = one.once.concat(one.daily);
    parts.daily = one.daily;
    if (!faults.length && Object.keys(one.kept || {}).length) {
      const two = await runOnce(parts, files, one.kept, false);
      if (!two) return ['The page froze when it was opened again with saved entries.'];
      two.errors.forEach(function (x) { faults.push('Script error after opening the page again with saved entries: ' + x + '.'); });
      if (one.typed && /Maple/.test(JSON.stringify(one.kept)) && !/Maple/.test(two.shown || '')) faults.push('Saved entries do not show after the page is closed and opened again.');
      if (two.wide.length) faults.push('Too wide for a phone when it has saved entries: ' + two.wide.join(', ') + '.');
    }
    if (!faults.length && one.lives) {
      const three = await runOnce(parts, files, one.kept, true);
      if (!three) return ['The page froze when there was no internet.'];
      three.errors.forEach(function (x) { faults.push('Script error when there is no internet: ' + x + '.'); });
    }
    return faults;
  }

  // The second reader's list. A "done" without a real piece of the code behind it does not count.
  function readReview(reply, parts) {
    let list = null;
    try { list = JSON.parse(reply.slice(reply.indexOf('['), reply.lastIndexOf(']') + 1)); } catch (e) { list = null; }
    if (!Array.isArray(list)) {      // a long answer can stop halfway: keep the lines that are whole
      list = [];
      for (let from = reply.indexOf('{'); from >= 0;) {
        let to = reply.indexOf('}', from);
        let one = null;
        for (; to >= 0 && !one; to = reply.indexOf('}', to + 1)) { try { one = JSON.parse(reply.slice(from, to + 1)); from = to; } catch (e) { one = null; } }
        if (!one) break;
        list.push(one);
        from = reply.indexOf('{', from);
      }
      if (!list.length) list = null;
    }
    if (!Array.isArray(list)) return null;
    // Readers copy code with other quote marks, or write a new line as \n. That is still the same code.
    const flat = function (s) { return String(s || '').replace(/\\n/g, '\n').replace(/[\s"'`\\]+/g, ''); };
    const all = flat(parts.main + parts.code);
    // The same thing listed more than once counts once, and only if every line about it is done.
    const lines = new Map();
    list.forEach(function (x) {
      if (!x || !x.asked) return;
      const key = String(x.asked).trim().toLowerCase();
      if (!lines.has(key) || x.done !== true) lines.set(key, x);
    });
    return Array.from(lines.values()).slice(0, 12).map(function (x) {
      const proof = String(x.code || '').replace(/\\n/g, '\n').split('\n').map(flat).filter(Boolean);
      const done = x.done === true && proof.join('').length > 7 && proof.every(function (line) { return all.includes(line); });
      return { asked: String(x.asked).slice(0, 160), done: done, why: done ? '' : String(x.why || 'It was not found in the app.').slice(0, 240) };
    });
  }

  const source = function (parts) { return '<title>' + parts.title + '</title>\n<main>\n' + parts.main + '\n</main>\n<script>\n' + parts.code + '\n<\/script>'; };

  // idea -> { cannot } or { parts, faults, asked }. ask(message, mode, answersNeeded) gives the AI's reply. step(n) tells the page how far it is.
  // One answer writes, one compares. A try with faults goes straight back to be repaired, so no answer is spent on comparing it.
  const ANSWERS = 4;
  async function make(idea, ask, step) {
    const request = 'THE IDEA:\n---\n' + idea + '\n---';
    const missing = function (r) { return (r.asked || []).filter(function (x) { return !x.done; }).length; };
    const open = function (r) { return missing(r) + ((r.parts.daily || []).length ? 1 : 0); };
    const better = function (a, b) { return a.faults.length < b.faults.length || (a.faults.length === b.faults.length && open(a) <= open(b)); };   // on a tie the newer one, which was repaired
    // A press that counts only once a day is asked about once. The writer keeps it when the idea says so.
    let asked = false;
    const pressedTwice = function (r) { return r.faults.length ? [] : (r.parts.daily || []).map(function (x) { return x + ' People do things more than once a day. Make every press count, unless the idea itself says once a day.'; }); };
    let best = null;
    let last = null;
    for (let left = ANSWERS; left > 0;) {
      step(last ? 'fix' : 'write');
      const wrong = last && last.faults.concat((last.asked || []).filter(function (x) { return !x.done; }).map(function (x) { return 'Asked for but not right: ' + x.asked + '. ' + x.why; }), pressedTwice(last));
      let parts;
      try {
        parts = read(await ask(!last ? request : request + (last.parts.main ? '\n\nYour last version is below. Someone used it and found these problems:\n' : '\n\nYour last try did not work:\n')
          + wrong.map(function (w, i) { return (i + 1) + '. ' + w; }).join('\n')
          + (last.parts.main ? '\n\nWrite the whole page again with every problem repaired. Keep what already works.\n\nYOUR LAST VERSION:\n' + source(last.parts) : ''), 'make', last ? 0 : ANSWERS));
        left--;
        // Told what is missing, the AI may say it cannot be done at all. A page that does nothing of what was asked is no help then.
        const useless = best && best.asked && best.asked.length && missing(best) === best.asked.length;
        if (parts.cannot) return best && !best.faults.length && !useless ? best : parts;
        step('try');
        last = { parts: parts, faults: await check(parts, idea), asked: null };
        while (!last.faults.length && !last.asked && left > 0) {
          step('compare');
          left--;
          last.asked = readReview(await ask('THE REQUEST:\n' + idea + '\n\nTHE CODE:\n' + source(parts) + ((parts.once || []).length ? '\n\nWHAT HAPPENED WHEN THE PAGE WAS USED:\n' + parts.once.join('\n') : ''), 'makecheck'), parts);
        }
      } catch (e) {
        if (best && !best.faults.length) return best;
        if (last && !last.faults.length) return last;
        throw e;
      }
      if (!best || better(last, best)) best = last;
      const twice = !asked && !last.faults.length && pressedTwice(last).length > 0;
      if (twice) asked = true;
      if (!last.faults.length && ((!missing(last) && !twice) || left < 2)) break;   // a repair for something missing has to be compared again
    }
    return best;
  }

  // The same app for the preview: it forgets its entries, and a runaway loop cannot freeze this page.
  async function preview(parts, id) {
    await loadAcorn();
    const memory = 'Object.defineProperty(window,"localStorage",{value:(function(){const m={};return{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]}}})()});';
    return build(Object.assign({}, parts, { code: watched(parts.code) }), await kit(), id, WATCH + memory);
  }

  return { make: make, preview: preview, checkFile: checkFile, read: read, check: check, readReview: readReview, build: build, kit: kit };
})();
