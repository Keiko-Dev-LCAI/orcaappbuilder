/* The one standard way to build here: the starter app (starter/main.py), filled in with the person's idea and
   already connected to Lightchain's AI, plus the exact steps that put it online.
   The steps are written here and checked by people. The AI never writes them, so it cannot get them wrong.
   Lesson 3 and every plan show this same text. */
const BUILD_STEPS = `## Build it and connect it to Lightchain
You need a Windows PC with Chrome or Edge. Everything happens in the browser, and there is no code to write.
1. **Get your app.** On the Build page, look at the box called **Your starter app** under your plan. Change any words you like, then press **Download my app**. You get one file, **main.py**, in your Downloads folder. If the browser asks about the file, choose Keep. If the name came out as main (1).py, rename it to main.py.
2. **Make your AI key.** The key lets your app ask Lightchain's AI and pay for the answers with your LCAI. (Is your LCAI still on Ethereum? Move it first with https://bridge.lightchain.ai.)
   - Open https://chat.lightchain.ai and press **Connect Wallet**. Use the wallet that holds your LCAI, and sign the message it shows.
   - Open https://chat.lightchain.ai/developer. If you land on the chat page again, you are not signed in yet.
   - Press **Top up**, type 5, press **Deposit** and say yes in your wallet. Keep a little more than 5 in the wallet for the network fee.
   - Look for the word **Authorized**. It means Lightchain may pay for your answers from that balance. If it says **Not authorized**, press **Top up** and then **Authorize**.
   - Press **Create key**. Type any name, and type 5 under **Lifetime spend cap**, the most this key can ever spend. Press **Create key** again.
   - Press **Copy key** and paste it into Notepad right away. It starts with lcai_ and is shown only once.
   - The key works like a password. It goes in one place only, Railway, in step 4. Never put it in main.py, on GitHub or in a chat.
3. **Put your file on GitHub.** GitHub is a free place to keep app files.
   - Open https://github.com and sign in or make an account. If you already have one, use that. Railway, in step 4, limits some new accounts.
   - Press **+**, then **New repository**. Type a short name with no spaces, choose **Private**, turn on **Add README** and press **Create repository**.
   - Press **Add file**, then **Upload files**. Drag main.py in and press **Commit changes**.
4. **Put your app online.** Railway is a company that runs apps.
   - Open https://railway.com and sign in with GitHub.
   - Press **New Project** and choose **GitHub repo**. If your repository is not in the list, choose **Configure GitHub App**, let Railway see that repository, and come back.
   - Pick your repository and press **Deploy Now**. Then click the box with its name.
   - Open **Variables** and press **New Variable**. The name is **LIGHTCHAIN_API_KEY** and the value is your key. Add it, then press **Deploy**. Without that last press the key does not count.
   - Open **Settings**, find **Networking** and press **Generate Domain**. That gives you a free web address that ends in up.railway.app.
5. **Try it.** Open that address and ask the AI a question. The answer can take a minute or two. Under it you see a Lightchain job number. That is how you know your app is connected to Lightchain's AI. If something is wrong, the app says what it is in plain words.
6. **Check it and share it.** Paste the address into **Launch Check** here. Then send the link to people. They can use your app on a phone.
7. **Your own web address, only if you want one.** The free address works for as long as you like. An address like yourname.com costs a yearly fee at a shop such as https://www.namecheap.com or https://www.cloudflare.com. To use it for this app you also need Railway's Hobby plan. In Railway open **Settings**, **Networking**, add your address as a custom domain, and copy the two records it shows you to the shop where you bought the address.`;

const BUILD_COSTS = `## What it costs
- Each AI answer: 0.04 LCAI with the AI model we picked. So 5 LCAI pays for about 120 answers. Other models cost 0.02 to 0.2 LCAI.
- GitHub and the web address: free.
- Railway: free to start, with no credit card. You begin on a 30-day trial. **When it ends your app stops** until you open https://railway.com/workspace/plans, choose the **Free** plan and deploy the app again. The Free plan includes $5 of use a month. Your app sleeps when nobody uses it, so the first visit takes a little longer.
- Railway checks your GitHub account by itself. A new account can end up on a **Limited Trial**, where apps cannot reach every place on the internet. If your app says it cannot reach Lightchain, open https://railway.com/verify. If Railway still says no, the Hobby plan takes that limit away.
- An app that never sleeps, or that has your own web address, needs Railway's Hobby plan: $5 a month in December 2026. Prices change, so look at https://railway.com/pricing.
- Your app stops at 20 answers for one visitor and 50 for everyone in a day. The count starts again when the app has been asleep, so the **spend cap on your key** is what really protects your LCAI. Nobody can spend more than you added.`;

const STARTER_FIELDS = [
  // key, name in the AI's answer, label on the page, help, most characters
  ['name', 'name', 'Name of the app', '', 60],
  ['intro', 'sentence', 'One sentence under the name', '', 200],
  ['item', 'people add', 'What people add to their own list', 'For example: a bill. Leave it empty for no list.', 60],
  ['sample', 'sample', 'An example of one line in that list', '', 120],
  ['asks', 'questions', 'Questions people can ask with one press', 'One on each line, 4 at most. If your app has a list, they show up once something is on it.', 480],
  ['shown', 'everyone sees', 'Facts everyone sees, and the AI uses', 'One on each line, like dates, prices or opening hours. Everyone with the link can read them.', 3000],
  ['job', 'ai job', "What Lightchain's AI does in your app", '', 600],
  ['linkText', '', 'Words on an extra button (optional)', 'For example: Order here.', 40],
  ['link', '', 'Where that button goes (optional)', 'A web address that starts with https://, like a form or a shared sheet you made.', 300]
];

// Ready-made products a plan may name. Each address was opened and read on 23 December 2026. The AI does not know what has closed since it learned.
const READY_PRODUCTS = [
  ['Google Sheets', 'https://sheets.google.com', 'one list or log that several people see and change'],
  ['Google Forms', 'https://forms.google.com', 'sign-ups, orders without payment, or messages from visitors to the owner'],
  ['Google Calendar', 'https://calendar.google.com', 'reminders and shared dates'],
  ['Google Drive', 'https://drive.google.com', 'photos and files'],
  ['Calendly', 'https://calendly.com', 'visitors who book a time'],
  ['Square Online', 'https://squareup.com/us/en/online-store', 'selling things and taking card payments'],
  ['Bitwarden', 'https://bitwarden.com', 'passwords and codes']
];

// Outside connections. The names are the KINDS in starter/main.py, which reads the facts. All are free and need no key.
const CONNECTIONS = [
  // name, words in the list, what it does for the plan
  ['', 'None', ''],
  ['weather', 'Weather for any town', 'the weather in any town in the world: now, by the hour and for 7 days, from Open-Meteo'],
  ['rates', 'Money rates', 'what one country\'s money is worth in another, once a day, from Frankfurter'],
  ['holidays', 'Public holidays', 'the coming public holidays of a country, from Nager.Date'],
  ['quakes', 'Earthquakes', 'earthquakes in the last 24 hours, from the US Geological Survey'],
  ['books', 'Books', 'finding books by title or writer, from Open Library'],
  ['lookup', 'Wikipedia', 'looking up any topic in Wikipedia'],
  ['page', 'A web page or news feed you choose', 'reading one public web page, news feed or free data address that the owner picks']
];
const PAGE_STEPS = `## Connect it to the web page
Your app will also read a page from the internet. This takes a little longer, so first get the basic app working. Then we do it together:
1. Find the page in Chrome that holds the facts. It has to open without signing in. Copy its address from the bar at the top.
2. Come back here. In the box **Your starter app**, find **Live facts from the internet** and paste the address there. Press **Try it**. You see the words your app will read. If the facts you need are not in them, try another page of that site, or its news feed (look for a link called RSS or Feed).
3. Press **Download my app** again. If the new file is called main (1).py, rename it to main.py.
4. On GitHub, open your repository. Press **Add file**, **Upload files**, drag the new main.py in and press **Commit changes**. It takes the place of the old one.
5. Railway sees the new file by itself. Give it about two minutes. Then open your app and ask it something that is on that page.`;

// The way on, after the basic app works: one change at a time with an AI that writes code.
const GROW_STEPS = `## Keep going, one change at a time
Your first app is simple on purpose. From here an AI that writes code can change it for you, and we check each new version before it goes online. You still write no code yourself.
1. **Get the basic app online first** and see that it answers. Then make a copy of that main.py in your Downloads folder and name the copy **main-works.py**. It is your way back.
2. **Pick one change.** Go to the box **Make it better** under your starter app. It has changes that fit your app, and you can type your own. Press **Copy the task**.
3. **Give it to a coding AI.** That is a chat AI that can write code, for example Grok (https://grok.com), ChatGPT (https://chatgpt.com) or Claude (https://claude.ai). You need an account there, and the free ones stop after some use. Start a new chat, attach your main.py with the paper clip or plus button, paste the task and send it. If it asks a question, answer in your own words.
4. **Get the new file.** Download the main.py it gives you. If it only shows the code, press its copy button, open Notepad, paste, and save it as **main.py** with **All files** chosen under Save as type.
5. **Check it here.** In the box **Make it better**, press **Check my new main.py**. We read it, open its page in your browser and press every button. If we find something, copy what we say back to the coding AI.
6. **Put it online.** On GitHub open your repository, press **Add file**, **Upload files**, drag the new main.py in and press **Commit changes**. Railway puts it online by itself in about two minutes.
7. **Try it on your PC and your phone, then run Launch Check.** If something is wrong, upload main-works.py again under the name main.py, and you are back where you were. If it is good, it is your new main-works.py. Then pick the next change.

Never give the coding AI your key or your wallet words. It does not need them.`;

function growTask(change, words) {
  return `The attached main.py is my small web app. It is called "${words.name}". ${words.intro}
I do not write code, so please do all of it for me.

MAKE THIS ONE CHANGE:
${change}

KEEP THESE AS THEY ARE:
- It stays one file, main.py, that uses only Python's own library. It runs on Railway, listens on the PORT variable and starts the same way.
- The answers keep coming from Lightchain's AI through chat-api.mainnet.lightchain.ai. The key is read from the variable LIGHTCHAIN_API_KEY. Never write a key in the file and never send it to the page.
- PEOPLE_LIMIT, DAY_LIMIT and LOOK_LIMIT stay, so nobody can use up my money.
- The "Runs on Lightchain" badge and the line that Lightchain did not make the app stay.
- What visitors write stays in their own browser. The server saves nothing, because its files are lost each time I put up a new version.
- Text from visitors, from the AI and from the internet goes on the page as plain text (textContent), never as HTML.
- Everything else in the app keeps working as it does now.

HOW IT SHOULD BE:
- It works on a phone and on a PC, with large text that is easy to read and a label on every box.
- New facts from the internet come only from free services that need no key. The server reads them, and Lightchain's AI gets the same facts with every question. If a service does not answer, say so on the page in plain words and never show made-up facts.
- No sign-in, no payments, nothing that needs an account.

If my change cannot be done well inside these rules, tell me so in plain words and do not change the file.
Otherwise give me the complete new main.py as one file, with nothing left out. After it, tell me in plain words what changed and three things I should try.`;
}

// Takes the AI's answer apart: the plan people read, and the words for the starter app.
function readStarter(reply, idea) {
  const thoughts = readThoughts(String(reply || '').replace(/\r/g, '')), text = thoughts.rest;
  const at = text.search(/^[#*`\s]*STARTER[*:`\s]*$/m);
  const words = { name: '', intro: '', item: '', sample: '', asks: [], shown: [], job: '', link: '', linkText: '', live: '', liveAddress: '', liveAsk: '', liveAsks: [], next: [] };
  const clean = s => s.replace(/[*`]/g, '').trim();
  const none = s => /^(none\b.*|n\/a|-|nothing|empty)\.?$/i.test(s) ? '' : s;
  if (at >= 0) {
    text.slice(at).split('\n').forEach(function (line) {
      const cut = line.indexOf(':');
      if (cut < 0) return;
      const key = clean(line.slice(0, cut)).replace(/^[-•\d.\s]+/, '').toLowerCase();
      const field = STARTER_FIELDS.find(f => f[1] && f[1] === key);
      const value = none(clean(line.slice(cut + 1)).replace(/^"(.*)"$/, '$1'));
      if (key === 'next changes') words.next = value.split('|').map(s => s.trim().slice(0, 200)).filter(Boolean).slice(0, 5);
      if (key === 'live facts') words.live = (CONNECTIONS.find(c => c[0] && c[0] === value.toLowerCase().split(/\W/)[0]) || [''])[0];
      if (key === 'live questions') words.liveAsks = value.split('|').map(s => s.trim().slice(0, 120)).filter(Boolean).slice(0, 3);
      if (!field) return;
      words[field[0]] = Array.isArray(words[field[0]]) ? value.split('|').map(s => s.trim()).filter(Boolean) : (field[0] === 'sample' ? value.split('|')[0].trim() : value).slice(0, field[4]);
    });
  }
  const plan = (at >= 0 ? text.slice(0, at) : text).replace(/\n[-`\s]*$/, '').trim();
  if (!words.name) words.name = 'My App';
  if (!words.job) words.job = 'Help people with this app: ' + String(idea || '').replace(/\s+/g, ' ').slice(0, 400);
  words.secrets = !!none(thoughts.said.secrets || '');
  const left = key => key in thoughts.said && !none(thoughts.said[key]);
  if (left('outside facts')) words.live = '';
  if (left('own list')) words.item = words.sample = '';
  if (words.live && !words.item && !words.shown.length) words.asks = [];
  if (!words.live) words.liveAsks = [];
  if (!words.asks.length && !words.liveAsks.length) words.asks = ['What can you help me with?'];
  words.asks = words.asks.slice(0, 3).map(s => s.slice(0, 120));
  words.shown = words.shown.slice(0, 40).map(s => s.slice(0, 200));
  return { plan: plan, words: words };
}

// Before the plan the AI writes down what it has to keep to. People do not see those lines, but the page keeps to them too.
function readThoughts(text) {
  const found = /^[#*`\s]*THINK[*:`\s]*\n([\s\S]*?)(?=^#{1,3} |^[*`\s]*(?:THE )?PLAN\b)/m.exec(text);
  const said = {};
  if (found) found[1].split('\n').forEach(function (line) {
    const part = /^[-•*`\d.\s]*([a-z ]+?)[*`\s]*:[*`\s]*(.*)$/i.exec(line);
    if (part) said[part[1].toLowerCase()] = part[2].replace(/[*`"“”]/g, '').trim();
  });
  return { said: said, rest: found ? text.slice(0, found.index) + text.slice(found.index + found[0].length).replace(/^[*`\s]*(?:THE )?PLAN\b[*:`\s]*\n/, '') : text };
}

const SECRETS_NOTE = `## Keep secrets out of it
Never write passwords, PIN codes, or bank, card, insurance or ID numbers in this app. The list is not locked, and it goes to the AI along with each question. For passwords and codes, use an app made to lock them away, such as Bitwarden (https://bitwarden.com).`;

// The steps go where the AI left room for them, or at the end.
function planWithSteps(plan, words) {
  const steps = BUILD_STEPS + (words && words.live === 'page' ? '\n\n' + PAGE_STEPS : '') + '\n\n' + BUILD_COSTS;
  const room = /^[*`\s]*\[STEPS\][*`\s]*$/m;
  const first = words && words.secrets ? SECRETS_NOTE + '\n\n' : '';
  return (room.test(plan) ? plan.replace(room, () => '\n' + first + steps + '\n') : plan + '\n\n' + first + steps) + '\n\n' + GROW_STEPS;
}

const STARTER_KEY = 'orcaapp_starter';
function starterWords() {
  try { return JSON.parse(localStorage.getItem(STARTER_KEY) || 'null'); } catch (e) { return null; }
}
function showStarter(words) {
  const card = document.getElementById('starter-card');
  const box = document.getElementById('starter-fields');
  if (!card || !box) return;
  card.style.display = document.getElementById('grow-card').style.display = words ? '' : 'none';
  document.getElementById('starter-note').textContent = '';
  if (!words) { try { localStorage.removeItem(STARTER_KEY); } catch (e) {} return; }
  try { localStorage.setItem(STARTER_KEY, JSON.stringify(words)); } catch (e) {}
  box.replaceChildren(...STARTER_FIELDS.map(function (f) {
    const group = document.createElement('div');
    const label = document.createElement('label');
    const many = Array.isArray(words[f[0]]);
    const input = document.createElement(many || f[0] === 'job' ? 'textarea' : 'input');
    group.className = 'field-group';
    label.className = 'field-label';
    label.textContent = f[2];
    label.htmlFor = input.id = 'starter-' + f[0];
    input.className = 'field-input';
    input.maxLength = f[4];
    if (input.tagName === 'TEXTAREA') input.rows = many ? 4 : 3;
    input.value = many ? words[f[0]].join('\n') : words[f[0]] || '';
    input.addEventListener('input', function () { try { localStorage.setItem(STARTER_KEY, JSON.stringify(starterFromForm())); } catch (e) {} });
    group.append(label);
    if (f[3]) {
      const help = document.createElement('div');
      help.className = 'field-sub';
      help.id = input.id + '-help';
      help.textContent = f[3];
      input.setAttribute('aria-describedby', help.id);
      group.append(help);
    }
    group.append(input);
    return group;
  }));
  document.getElementById('live-kind').replaceChildren(...CONNECTIONS.map(c => new Option(c[1], c[0])));
  LIVE_FIELDS.forEach(function (f) {
    const input = document.getElementById(f[0]);
    input.value = f[1] === 'liveAsks' ? (words.liveAsks || []).join('\n') : words[f[1]] || '';
    input.oninput = function () { liveLook(); try { localStorage.setItem(STARTER_KEY, JSON.stringify(starterFromForm())); } catch (e) {} };
  });
  liveLook();
  showGrow(words);
}
const LIVE_FIELDS = [['live-kind', 'live'], ['live-address', 'liveAddress'], ['live-ask', 'liveAsk'], ['live-asks', 'liveAsks']];
// Only the parts that count for the chosen connection are shown.
function liveLook() {
  const kind = document.getElementById('live-kind').value;
  document.getElementById('live-page').style.display = kind === 'page' ? '' : 'none';
  document.getElementById('live-ask-group').style.display = kind === 'page' && document.getElementById('live-address').value.includes('{asked}') ? '' : 'none';
  document.getElementById('live-asks-group').style.display = kind ? '' : 'none';
  document.getElementById('live-ready').textContent = !kind ? 'Your app does not read anything from the internet. It still uses the AI on Lightchain.'
    : kind === 'page' ? 'Get your basic app working first. Then come back, paste the address here, try it, and download your app again.'
    : 'This is already connected in the app you download. It is free, and there is nothing to set up. The AI on Lightchain gets the same facts.';
}
function showGrow(words) {
  const pick = document.getElementById('grow-pick');
  pick.replaceChildren(...(words.next || []).map(x => new Option(x, x)), new Option('My own change (type it below)', ''));
  pick.onchange = growLook;
  growLook();
  document.getElementById('grow-note').textContent = '';
}
function growLook() {
  document.getElementById('grow-own-group').style.display = document.getElementById('grow-pick').value ? 'none' : '';
}
async function copyGrow() {
  const note = document.getElementById('grow-note');
  const change = document.getElementById('grow-pick').value || document.getElementById('grow-own').value.trim();
  if (!change) { note.textContent = 'Type the change you want first. One change at a time works best.'; document.getElementById('grow-own').focus(); return; }
  const task = growTask(change, starterFromForm());
  try { await navigator.clipboard.writeText(task); note.textContent = 'The task is copied. Open your coding AI, attach your main.py, paste the task and send it.'; }
  catch (e) { const box = document.createElement('textarea'); box.className = 'field-input'; box.rows = 8; box.readOnly = true; box.value = task; note.replaceChildren('Your browser did not let us copy. Mark this text and copy it:', box); box.select(); }
}
// Reads a changed main.py on our server without running it, then opens its page here, sealed off, and presses the buttons.
async function checkGrown(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  const note = document.getElementById('grow-note');
  note.textContent = 'Checking ' + file.name + '. This takes a few seconds.';
  try {
    const text = await file.text();
    const got = await apiPost('/api/appfile', { file: text }, 30000);
    const found = got.problems.slice();
    let unsure = [];
    if (got.page && !found.length) {
      const page = got.page.replace('/*APP*/', () => JSON.stringify(Object.assign({ liveBox: '', thanks: ['', ''] }, got.words)).replace(/</g, '\\u003c'))
        .replace(/src="https:\/\/orcaappbuilder\.win\/[^"]*"/g, 'src="data:,"');
      const seen = await AppMaker.checkFile(page);
      found.push(...seen.found);
      unsure = seen.unsure;
    }
    const list = document.createElement('ul');
    list.className = 'maker-list';
    list.append(...found.map(x => Object.assign(document.createElement('li'), { textContent: x })));
    note.replaceChildren(found.length ? 'Do not put this one online yet. Copy this to your coding AI:' : 'Nothing broken was found. The app can start, it still uses Lightchain\'s AI and your key is not in the file. We did not check that its facts and answers are right, so try it well once it is online.');
    if (found.length) note.append(list);
    if (unsure.length) note.append(Object.assign(document.createElement('p'), { textContent: 'What this check could not see: ' + unsure.join(' ') }));
  } catch (e) { note.textContent = 'The check did not run. ' + aiErrorText(e); }
}
async function tryLive() {
  const box = document.getElementById('live-found');
  const address = document.getElementById('live-address').value.trim();
  if (!/^https:\/\/\S+\.\S+/.test(address)) { box.textContent = 'Paste a full web address that starts with https://'; document.getElementById('live-address').focus(); return; }
  box.textContent = 'Reading the page ...';
  let got;
  try { got = await apiPost('/api/connection', { address: address }, 30000); } catch (e) { got = { error: aiErrorText(e) }; }
  if (got.error) { box.textContent = got.error; return; }
  const list = document.createElement('div');
  list.className = 'live-words';
  list.tabIndex = 0;
  list.append(...got.words.map(line => Object.assign(document.createElement('p'), { textContent: line })));
  box.replaceChildren('Your app can read this page. It finds ' + got.lines + ' lines. These come first:', list);
}
function starterFromForm() {
  const words = { next: (starterWords() || {}).next || [] };
  LIVE_FIELDS.forEach(function (f) {
    const value = document.getElementById(f[0]).value.trim();
    words[f[1]] = f[1] === 'liveAsks' ? value.split('\n').map(s => s.trim().slice(0, 200)).filter(Boolean).slice(0, 4) : value;
  });
  STARTER_FIELDS.forEach(function (f) {
    const value = document.getElementById('starter-' + f[0]).value.trim();
    words[f[0]] = f[0] === 'asks' || f[0] === 'shown'
      ? value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, f[0] === 'asks' ? 4 : 40).map(s => s.slice(0, 200)) : value;
  });
  return words;
}
// Puts the words in the file as plain data. Letters that could end the text early are written as codes.
function fillStarter(file, words) {
  const data = JSON.stringify(words).replace(/[\u007f-\uffff'<>]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const line = /^APP = json\.loads\(r'''.*'''\)$/m;
  if (!line.test(file)) throw new Error('The starter app could not be read. Please try again.');
  return file.replace(line, () => "APP = json.loads(r'''" + data + "''')");
}
async function downloadStarter() {
  const note = document.getElementById('starter-note');
  if (onPhone()) { note.textContent = PHONE_NOTE; return; }
  const words = starterFromForm();
  if (!words.name) { note.textContent = 'Give your app a name first.'; document.getElementById('starter-name').focus(); return; }
  // The AI makes up examples for the owner's facts. Everyone would read them, so they are changed or cleared first.
  if (words.shown.some(s => /^example:/i.test(s))) { note.textContent = 'Some facts still start with "Example:". They are made up. Write your own, or clear the box, then press Download again.'; document.getElementById('starter-shown').focus(); return; }
  if (words.link && !/^https:\/\/\S+\.\S+/.test(words.link)) { note.textContent = 'The extra button needs a full web address that starts with https://'; document.getElementById('starter-link').focus(); return; }
  // The basic app comes first. Without an address there is no page to read yet.
  if (words.live === 'page' && !words.liveAddress) words.live = '';
  if (words.live === 'page' && !/^https:\/\/\S+\.\S+/.test(words.liveAddress)) { note.textContent = 'The page your app reads needs a full web address that starts with https://'; document.getElementById('live-address').focus(); return; }
  try {
    const res = await fetch('starter/main.py?v=' + document.getElementById('starter-card').dataset.file, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('The file did not load. Check your internet connection and try again.');
    const url = URL.createObjectURL(new Blob([fillStarter(await res.text(), Object.assign({}, words, { next: undefined }))], { type: 'application/octet-stream' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'main.py';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    note.textContent = 'Your app is in your Downloads folder. It is called main.py. Next: step 2 of your plan.';
  } catch (e) { note.textContent = (e && e.message) || 'The file did not load. Please try again.'; }
}

// Building needs a PC. A phone can read everything here.
const PHONE_NOTE = 'Building is done on a Windows PC, not on a phone. You can read everything here on your phone.';
function onPhone() {
  const nav = navigator;
  return !!(nav.userAgentData && nav.userAgentData.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent)
    || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
}
// A button and not a link: Cloudflare rewrites mail links that stand in the page.
function emailLink() {
  location.href = 'mailto:?subject=' + encodeURIComponent('Build my app') + '&body=' + encodeURIComponent('Open this on my Windows PC: https://orcaappbuilder.win');
}
if (onPhone()) document.documentElement.classList.add('on-phone');
