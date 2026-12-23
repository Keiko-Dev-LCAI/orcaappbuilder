/* The one standard way to build here: the starter app (starter/main.py), filled in with the person's idea and
   already connected to Lightchain's AI, plus the exact steps that put it online.
   The steps are written here and checked by people. The AI never writes them, so it cannot get them wrong.
   Lesson 3 and every plan show this same text. */
const BUILD_STEPS = `## Build it and connect it to Lightchain
You need a Windows PC with Chrome or Edge. Everything happens in the browser, and there is no code to write.
1. **Get your app.** On the Build page, look at the box called **Your starter app** under your plan. Change any words you like, then press **Download my app**. You get one file, **main.py**, in your Downloads folder. If the browser asks about the file, choose Keep. If the name came out as main (1).py, rename it to main.py.
2. **Make a wallet just for this app.** A wallet is how you pay Lightchain. Open https://metamask.io, press **Get MetaMask**, add it to your browser and create a new wallet. Write its recovery phrase on paper and never type it into any website or chat.
3. **Get free test coins.** Open https://lightfaucet.ai, paste your wallet's address and press the Send button. You get 2 test LCAI, once a day. They have no value. They let you try everything for free.
4. **Make your AI key.** Open https://chat.testnet.lightchain.ai and connect your wallet. Then open its Developer page: https://chat.testnet.lightchain.ai/developer. Add about 1.5 of your 2 test LCAI to the balance there. MetaMask asks you to approve it, and the rest pays the small network fee. Then make a key. It starts with lcai_ and is shown only once, so copy it into Notepad right away. The key works like a password. It goes in one place only, Railway, in step 6. Never put it in main.py, on GitHub or in a chat.
5. **Put your file on GitHub.** GitHub is a free place to keep app files. Open https://github.com and make an account. Press **+**, then **New repository**. Type a short name with no spaces, choose **Private**, turn on **Add README** and press **Create repository**. Then press **Add file**, **Upload files**, drag main.py in, and press **Commit changes**.
6. **Put your app online.** Railway is a company that runs apps. Open https://railway.com and sign in with GitHub. Make a new project, choose **Deploy from GitHub repo** and pick your repository. Open the **Variables** tab, add one called **LIGHTCHAIN_API_KEY**, paste your key as its value, and press **Deploy** so the change counts. Then open **Settings**, find **Networking** and press **Generate Domain**. That gives you a free web address that ends in up.railway.app.
7. **Try it.** Open that address and ask the AI a question. The answer can take a minute or two. Under it you see a Lightchain job number. That is how you know your app is connected to Lightchain's AI.
8. **Check it and share it.** Paste the address into **Launch Check** here. Then send the link to people. They can use your app on a phone.
9. **Switch to real LCAI when you like how it works.** The test network is for trying things out. Get LCAI on Uniswap (https://app.uniswap.org) and move it to Lightchain with https://bridge.lightchain.ai. Make a new key, with a spending limit, at https://chat.lightchain.ai/developer. Put it in Railway in place of the old one. Nothing else changes.
10. **Your own web address, only if you want one.** The free address works for as long as you like. An address like yourname.com costs a yearly fee at a shop such as https://www.namecheap.com or https://www.cloudflare.com. To use it for this app you also need Railway's Hobby plan. In Railway open **Settings**, **Networking**, add your address as a custom domain, and copy the two records it shows you to the shop where you bought the address.`;

const BUILD_COSTS = `## What it costs
- Trying it: nothing. The test coins, the GitHub account and the web address are free, and Railway does not ask for a credit card.
- Railway starts you on a 30-day trial. **When it ends your app stops** until you open https://railway.com/workspace/plans, choose the **Free** plan and deploy the app again. The Free plan includes $5 of use a month. Your app sleeps when nobody uses it, so the first visit takes a little longer.
- An app that never sleeps, or that has your own web address, needs Railway's Hobby plan: $5 a month in December 2026. Prices change, so look at https://railway.com/pricing.
- Real use: 0.02 to 0.2 LCAI for each AI answer, depending on the AI model.
- Your app stops at 20 answers for one visitor and 50 for everyone in a day. The count starts again when the app has been asleep, so the **spending limit on your key** is what really protects your money. Set one in step 9, and add only a little LCAI at a time.`;

const STARTER_FIELDS = [
  // key, name in the AI's answer, label on the page, help, most characters
  ['name', 'name', 'Name of the app', '', 60],
  ['intro', 'sentence', 'One sentence under the name', '', 200],
  ['item', 'people add', 'What people add to their own list', 'For example: a bill. Leave it empty for no list.', 60],
  ['sample', 'sample', 'An example of one line in that list', '', 120],
  ['asks', 'questions', 'Questions people can ask with one press', 'One on each line, 4 at most.', 480],
  ['shown', 'everyone sees', 'Facts everyone sees, and the AI uses', 'One on each line, like dates, prices or opening hours. Everyone with the link can read them.', 3000],
  ['job', 'ai job', "What Lightchain's AI does in your app", '', 600],
  ['linkText', '', 'Words on an extra button (optional)', 'For example: Order here.', 40],
  ['link', '', 'Where that button goes (optional)', 'A web address that starts with https://, like a form or a shared sheet you made.', 300]
];

// Takes the AI's answer apart: the plan people read, and the words for the starter app.
function readStarter(reply, idea) {
  const text = String(reply || '').replace(/\r/g, '');
  const at = text.search(/^[#*`\s]*STARTER[*:`\s]*$/m);
  const words = { name: '', intro: '', item: '', sample: '', asks: [], shown: [], job: '', link: '', linkText: '' };
  const clean = s => s.replace(/[*`]/g, '').trim();
  const none = s => /^(none|n\/a|-|nothing|empty)\.?$/i.test(s) ? '' : s;
  if (at >= 0) {
    text.slice(at).split('\n').forEach(function (line) {
      const cut = line.indexOf(':');
      if (cut < 0) return;
      const key = clean(line.slice(0, cut)).replace(/^[-•\d.\s]+/, '').toLowerCase();
      const field = STARTER_FIELDS.find(f => f[1] && f[1] === key);
      if (!field) return;
      const value = none(clean(line.slice(cut + 1)).replace(/^"(.*)"$/, '$1'));
      words[field[0]] = Array.isArray(words[field[0]]) ? value.split('|').map(s => s.trim()).filter(Boolean) : value.slice(0, field[4]);
    });
  }
  const plan = (at >= 0 ? text.slice(0, at) : text).replace(/\n[-`\s]*$/, '').trim();
  if (!words.name) words.name = 'My App';
  if (!words.job) words.job = 'Help people with this app: ' + String(idea || '').replace(/\s+/g, ' ').slice(0, 400);
  if (!words.asks.length) words.asks = ['What can you help me with?'];
  words.asks = words.asks.slice(0, 4).map(s => s.slice(0, 120));
  words.shown = words.shown.slice(0, 40).map(s => s.slice(0, 200));
  return { plan: plan, words: words };
}

// The steps go where the AI left room for them, or at the end.
function planWithSteps(plan) {
  const steps = BUILD_STEPS + '\n\n' + BUILD_COSTS;
  const room = /^[*`\s]*\[STEPS\][*`\s]*$/m;
  return room.test(plan) ? plan.replace(room, () => '\n' + steps + '\n') : plan + '\n\n' + steps;
}

const STARTER_KEY = 'orcaapp_starter';
function starterWords() {
  try { return JSON.parse(localStorage.getItem(STARTER_KEY) || 'null'); } catch (e) { return null; }
}
function showStarter(words) {
  const card = document.getElementById('starter-card');
  const box = document.getElementById('starter-fields');
  if (!card || !box) return;
  card.style.display = words ? '' : 'none';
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
}
function starterFromForm() {
  const words = {};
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
  if (words.link && !/^https:\/\/\S+\.\S+/.test(words.link)) { note.textContent = 'The extra button needs a full web address that starts with https://'; document.getElementById('starter-link').focus(); return; }
  try {
    const res = await fetch('starter/main.py?v=' + document.getElementById('starter-card').dataset.file, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('The file did not load. Check your internet connection and try again.');
    const url = URL.createObjectURL(new Blob([fillStarter(await res.text(), words)], { type: 'application/octet-stream' }));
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
if (onPhone()) document.documentElement.classList.add('on-phone');
