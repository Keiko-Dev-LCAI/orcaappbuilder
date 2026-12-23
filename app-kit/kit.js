// Ready-made parts for a one-page app: keeping entries, dates, messages, and free live information.
// OrcaAppBuilder puts this in every app it makes. It needs nothing else.
const kit = (function () {
  const KEY = document.documentElement.dataset.app || 'my-app';
  class Plain extends Error {}
  let memory = {};      // used when this browser will not keep anything
  let trouble = false;

  function read(name) {
    try { return localStorage.getItem(KEY + ':' + name); } catch (e) { return memory[name] || null; }
  }
  function write(name, text) {
    memory[name] = text;
    try {
      localStorage.setItem(KEY + ':' + name, text);
    } catch (e) {
      if (!trouble) say('This browser is not keeping your entries. Use "Save a copy" before you close the page.');
      trouble = true;
    }
  }

  // Entries
  function load(start) {
    let kept = null;
    try { kept = JSON.parse(read('data')); } catch (e) { kept = null; }
    if (Array.isArray(start)) return Array.isArray(kept) ? kept : start;
    return kept && typeof kept === 'object' && !Array.isArray(kept) ? Object.assign({}, start, kept) : Object.assign({}, start);
  }
  function save(data) { write('data', JSON.stringify(data)); }

  // Days are text like "2027-03-09", always in the person's own time.
  const two = function (n) { return String(n).padStart(2, '0'); };
  const text = function (d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
  const noon = function (day) { const p = String(day).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
  function today() { return text(new Date()); }
  function addDays(day, n) { const d = noon(day); d.setDate(d.getDate() + Number(n)); return text(d); }
  function daysBetween(from, to) { return Math.round((noon(to) - noon(from)) / 864e5); }
  function weekday(day) { return noon(day).toLocaleDateString('en-US', { weekday: 'long' }); }
  function niceDay(day) { return noon(day).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); }
  // Birthdays and other days that come back each year. The day itself counts, so on a birthday the answer is today.
  function yearsBetween(from, to) {
    const a = String(from).split('-').map(Number);
    const b = String(to).split('-').map(Number);
    return b[0] - a[0] - (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2]) ? 1 : 0);
  }
  function nextYearly(day) {
    const p = String(day).split('-').map(Number);
    const now = today();
    const inYear = function (y) { return text(new Date(y, p[1] - 1, p[2], 12)); };
    const y = Number(now.slice(0, 4));
    return inYear(y) >= now ? inYear(y) : inYear(y + 1);
  }
  // The week starts on the day it starts on where the person lives.
  function thisWeek(day) {
    let first = 7;
    try { const l = new Intl.Locale(navigator.language); first = (l.getWeekInfo ? l.getWeekInfo() : l.weekInfo).firstDay; } catch (e) { first = 7; }
    const now = today();
    const start = addDays(now, -((noon(now).getDay() - first + 7) % 7));
    return day >= start && day < addDays(start, 7);
  }
  function newDay(fn) {
    const look = function () {
      const last = read('day');
      const now = today();
      if (last === now) return;
      write('day', now);
      if (last) fn(last);
    };
    look();
    setInterval(look, 30000);
    document.addEventListener('visibilitychange', look);
  }

  // Page parts. Text always goes in as text, so nothing a person types can break the page.
  function make(tag, props) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(function (pair) {
      const name = pair[0];
      const value = pair[1];
      if (value === null || value === undefined) return;
      if (name.slice(0, 2) === 'on') node.addEventListener(name.slice(2).toLowerCase(), value);
      else if (name === 'class') node.className = value;
      else if (name === 'style' && typeof value === 'object') Object.assign(node.style, value);
      else if (name in node && name !== 'list' && name !== 'form') node[name] = value;
      else node.setAttribute(name, value);
    });
    node.append(...Array.prototype.slice.call(arguments, 2).flat(9).filter(function (x) { return x !== null && x !== undefined && x !== false; }));
    return node;
  }
  function show(where) {
    const node = typeof where === 'string' ? document.getElementById(where.replace(/^#/, '')) : where;
    node.replaceChildren(...Array.prototype.slice.call(arguments, 1).flat(9).filter(function (x) { return x !== null && x !== undefined && x !== false; }));
    return node;
  }
  let timer = 0;
  function say(words) {
    let box = document.querySelector('.kit-say');
    if (!box) {
      box = make('div', { class: 'kit-say', role: 'status' });
      document.body.append(box);
    }
    box.textContent = words;
    clearTimeout(timer);
    timer = setTimeout(function () { box.remove(); }, 6000);
  }
  function ask(question, yes) {
    return new Promise(function (answer) {
      const from = document.activeElement;
      const end = function (value) { veil.remove(); if (from && from.focus) from.focus(); answer(value); };
      const no = make('button', { class: 'quiet', type: 'button', onclick: function () { end(false); } }, 'Cancel');
      const veil = make('div', { class: 'kit-veil', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': question, onkeydown: function (e) { if (e.key === 'Escape') end(false); } },
        make('div', { class: 'card' }, make('p', {}, question), make('div', { class: 'row' }, make('button', { type: 'button', onclick: function () { end(true); } }, yes || 'Yes'), no)));
      document.body.append(veil);
      no.focus();
    });
  }
  function money(amount, code) {
    const n = Number(amount) || 0;
    if (!code) return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n.toLocaleString(undefined, { style: 'currency', currency: code });
  }

  // Live information. Free, with no key. Each of these gives a promise.
  async function get(url) {
    let answer;
    try { answer = await fetch(url, { signal: AbortSignal.timeout(15000) }); } catch (e) { throw new Plain('Could not get live information. Check your internet connection and try again.'); }
    if (answer.status === 404) return null;
    if (!answer.ok) throw new Plain('The information service is busy. Wait a minute and try again.');
    return answer.json();
  }
  const words = function (value, what) {
    const s = String(value === null || value === undefined ? '' : value).trim();
    if (!s) throw new Plain('Type ' + what + ' first.');
    return s;
  };
  const SKY = [[0, 'Clear', '☀️'], [1, 'Mostly clear', '🌤️'], [2, 'Partly cloudy', '⛅'], [3, 'Cloudy', '☁️'], [48, 'Fog', '🌫️'], [57, 'Drizzle', '🌦️'], [67, 'Rain', '🌧️'], [77, 'Snow', '❄️'], [82, 'Rain showers', '🌧️'], [86, 'Snow showers', '🌨️'], [99, 'Thunderstorm', '⛈️']];
  const sky = function (code) { return SKY.find(function (s) { return code <= s[0]; }) || SKY[3]; };
  async function weather(town) {
    // "Austin, TX" is looked up as Austin, and the part after the comma picks the right one.
    const asked = words(town, 'a town').split(',').map(function (x) { return x.trim(); });
    const found = ((await get('https://geocoding-api.open-meteo.com/v1/search?count=20&language=en&format=json&name=' + encodeURIComponent(asked[0]))) || {}).results || [];
    if (!found.length) throw new Plain('No town called "' + asked[0] + '" was found. Check the spelling.');
    const STATES = 'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming,DC District of Columbia'.split(',');
    const wide = asked.slice(1).filter(Boolean).map(function (part) {
      const state = STATES.find(function (s) { return s.slice(0, 2) === part.toUpperCase(); });
      return (state ? state.slice(3) : part).toLowerCase();
    });
    const at = found.find(function (p) {
      const names = [p.admin1, p.admin2, p.country, p.country_code].filter(Boolean).map(function (x) { return x.toLowerCase(); });
      return wide.every(function (part) { return names.includes(part); });
    });
    if (!at) throw new Plain('No "' + asked.join(', ') + '" was found. Try the town name alone.');
    const us = at.country_code === 'US';
    const w = await get('https://api.open-meteo.com/v1/forecast?latitude=' + at.latitude + '&longitude=' + at.longitude
      + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&hourly=temperature_2m&forecast_days=7&timezone=auto'
      + (us ? '&temperature_unit=fahrenheit&wind_speed_unit=mph' : ''));
    if (!w || !w.current || !w.daily) throw new Plain('There is no weather for that town right now. Try again later.');
    const now = sky(w.current.weather_code);
    const clock = function (stamp) { return new Date(stamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
    // The night after a day: its coldest hour from 6 in the evening to 9 the next morning.
    const night = function (i) {
      const hours = ((w.hourly || {}).temperature_2m || []).slice(i * 24 + 18, i * 24 + 34).filter(function (t) { return typeof t === 'number'; });
      const low = hours.length ? Math.min.apply(null, hours) : w.daily.temperature_2m_min[i];
      return { low: Math.round(low), freezes: low <= (us ? 32 : 0) };
    };
    return {
      place: [at.name, at.admin1, at.country].filter(Boolean).join(', '),
      degrees: us ? '°F' : '°C',
      speed: us ? 'mph' : 'km/h',
      now: { temp: Math.round(w.current.temperature_2m), feels: Math.round(w.current.apparent_temperature), humidity: w.current.relative_humidity_2m, wind: Math.round(w.current.wind_speed_10m), sky: now[1], icon: now[2] },
      days: w.daily.time.map(function (day, i) {
        const s = sky(w.daily.weather_code[i]);
        return { day: day, weekday: weekday(day), high: Math.round(w.daily.temperature_2m_max[i]), low: Math.round(w.daily.temperature_2m_min[i]), night: night(i), rainChance: w.daily.precipitation_probability_max[i] || 0, sunrise: clock(w.daily.sunrise[i]), sunset: clock(w.daily.sunset[i]), sky: s[1], icon: s[2] };
      }),
    };
  }
  async function rates(code) {
    const base = words(code, 'a money code, like USD,').toUpperCase();
    const r = await get('https://api.frankfurter.dev/v1/latest?base=' + encodeURIComponent(base));
    if (!r || !r.rates) throw new Plain('No rates were found for "' + base + '". Use a money code like USD or EUR.');
    r.rates[base] = 1;
    return { base: base, day: r.date, rates: r.rates };
  }
  async function books(about) {
    const r = await get('https://openlibrary.org/search.json?limit=20&fields=title,author_name,first_publish_year&q=' + encodeURIComponent(words(about, 'a title or a writer')));
    return ((r && r.docs) || []).map(function (b) { return { title: b.title, author: (b.author_name || ['Unknown']).join(', '), year: b.first_publish_year || '' }; });
  }
  async function lookUp(topic) {
    const r = await get('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(words(topic, 'a topic').replace(/\s+/g, '_')));
    if (!r || !r.extract) throw new Plain('Nothing was found for "' + topic + '". Try another word for it.');
    return { title: r.title, text: r.extract, link: r.content_urls ? r.content_urls.desktop.page : '' };
  }
  async function quakes() {
    const r = await get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson');
    return ((r && r.features) || []).map(function (q) { return { place: q.properties.place, size: q.properties.mag, time: new Date(q.properties.time).toLocaleString() }; });
  }

  // A live request that failed says why, even when the app's own script did not look for it.
  // step="0.1" with min="0.01" makes a browser refuse 2.5. Parts of a whole are always allowed when either one has a part.
  const anyPart = function () {
    document.querySelectorAll('input[type=number]').forEach(function (n) {
      if (n.step !== 'any' && [n.step, n.min].some(function (v) { return v !== '' && !Number.isInteger(Number(v)); })) n.step = 'any';
    });
  };
  ['focusin', 'click', 'keydown'].forEach(function (name) { document.addEventListener(name, anyPart, true); });
  addEventListener('unhandledrejection', function (event) {
    if (event.reason instanceof Plain) { event.preventDefault(); say(event.reason.message); }
  });

  // Entries live in this one browser, so every app that keeps some can also save them to a file.
  function saveCopy() {
    const link = make('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ app: KEY, day: read('day'), data: JSON.parse(read('data') || 'null') })], { type: 'application/json' })), download: (document.title || 'my app').replace(/[^\p{L}\p{N}]+/gu, '-') + '-' + today() + '.json' });
    link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000);
  }
  async function openCopy(file) {
    let copy = null;
    try { copy = JSON.parse(await file.text()); } catch (e) { copy = null; }
    if (!copy || copy.app !== KEY || !copy.data) { say('That file is not a saved copy from this app.'); return; }
    if (!(await ask('Replace what is here now with the saved copy?', 'Replace'))) return;
    write('data', JSON.stringify(copy.data));
    if (copy.day) write('day', copy.day);
    location.reload();
  }
  document.addEventListener('DOMContentLoaded', function () {
    const foot = document.querySelector('.kit-foot[data-keeps]');
    if (!foot) return;
    const pick = make('input', { type: 'file', accept: '.json', hidden: true, onchange: function () { if (pick.files[0]) openCopy(pick.files[0]); pick.value = ''; } });
    foot.prepend(make('p', {}, 'Your entries stay in this browser on this device. Clearing the browser erases them, so save a copy now and then.'),
      make('p', { class: 'row' }, make('button', { type: 'button', class: 'quiet', 'data-kit': '1', onclick: saveCopy }, 'Save a copy'), make('button', { type: 'button', class: 'quiet', 'data-kit': '1', onclick: function () { pick.click(); } }, 'Open a saved copy'), pick));
  });

  return { load, save, today, addDays, daysBetween, niceDay, weekday, thisWeek, nextYearly, yearsBetween, newDay, make, show, say, ask, money, weather, rates, books, lookUp, quakes };
})();
