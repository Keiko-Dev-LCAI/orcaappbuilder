# Your app, already connected to Lightchain's AI (the AIVM).
# This one file is the page people see and the small server behind it.
# It needs one setting on Railway: LIGHTCHAIN_API_KEY. Never type the key in this file.
import json, os, secrets, threading, time, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

# The words of your app. To change them, use the form on OrcaAppBuilder and download this file again.
APP = json.loads(r'''{"name": "My App", "intro": "", "item": "", "sample": "", "shown": [], "asks": [], "job": "", "link": "", "linkText": ""}''')

KEY = os.environ.get('LIGHTCHAIN_API_KEY', '').strip()
PEOPLE_LIMIT = int(os.environ.get('VISITOR_LIMIT', '20'))  # answers for one visitor in a day
DAY_LIMIT = int(os.environ.get('DAILY_LIMIT', '50'))       # answers for everyone in a day (counted again from 0 after a restart)
# A key from the test network and a key from the real one look the same, so the app finds out which one it has.
NETWORKS = [('real', 'https://chat-api.mainnet.lightchain.ai/v1'), ('test', 'https://chat-api.testnet.lightchain.ai/v1')]
MODELS = [os.environ.get('LIGHTCHAIN_MODEL', ''), 'gemma4:26b', 'gpt-oss:20b', 'qwen3.6:27b', 'mistral-small:24b', 'gemma4:e2b', 'llama3-8b']

lock = threading.Lock()
jobs = {}
used = {'day': '', 'all': 0}
found = {}
seats = threading.BoundedSemaphore(4)  # Lightchain takes four questions at a time from one key


class Told(Exception):
    """A problem with a sentence that can be shown to the visitor."""


def call(base, path, body=None):
    request = urllib.request.Request(base + path, data=json.dumps(body).encode() if body else None, headers={
        'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'User-Agent': 'my-app/1.0'})
    with urllib.request.urlopen(request, timeout=300) as answer:
        return json.load(answer)


def network():
    """Which network the key belongs to, and which AI model to use there."""
    with lock:
        if found:
            return dict(found)
    if not KEY:
        raise Told('The owner still has to add the Lightchain key on Railway.')
    for name, base in NETWORKS:
        try:
            live = [m['id'] for m in call(base, '/models').get('data', [])]
        except urllib.error.HTTPError as problem:
            if problem.code == 401:
                continue
            raise
        good = [m for m in MODELS if m in live] or live
        if not good:
            raise Told('No AI is free on Lightchain right now. Please try again in a few minutes.')
        with lock:
            found.update(name=name, base=base, models=good[:2])
            return dict(found)
    raise Told('Lightchain does not know this key. The owner should make a new one and put it in Railway.')


def ask(question, items, today):
    net = network()
    about = ['You are the helper inside an app called ' + APP['name'] + '. ' + APP['intro'], APP['job'],
             'Use short, plain sentences and no tables. Today is ' + today + '.',
             'Use only the facts below and what the person writes. If the answer is not there, say so. Never make up a date, a price or a name.']
    if APP['shown']:
        about.append('Facts from the owner of the app:\n- ' + '\n- '.join(APP['shown']))
    if APP['item']:
        about.append('What this person has saved in the app:\n- ' + '\n- '.join(items) if items else 'This person has not saved anything in the app yet.')
    model = net['models'][0]
    body = {'model': model, 'messages': [
        {'role': 'system', 'content': '\n'.join(about)}, {'role': 'user', 'content': question}]}
    try:
        reply = call(net['base'], '/chat/completions', body)
    except urllib.error.HTTPError as problem:
        if problem.code == 401:
            with lock:
                found.clear()  # the key was changed or removed, so look again next time
        if problem.code < 500:
            raise
        time.sleep(3)  # the computers that run this AI failed, so ask the second one on the list
        body['model'] = model = net['models'][-1]
        reply = call(net['base'], '/chat/completions', body)
    text = (reply['choices'][0]['message']['content'] or '').strip()
    if not text:
        raise Told('The AI sent back an empty answer. Please ask again.')
    proof = reply.get('lightchain') or {}
    return {'answer': text, 'job': str(proof.get('job_id') or ''), 'network': net['name'], 'model': model}


def work(number, question, items, today):
    try:
        with seats:
            result = ask(question, items, today)
    except Told as problem:
        result = {'error': str(problem)}
    except urllib.error.HTTPError as problem:
        print('Lightchain said', problem.code, problem.read(300), flush=True)  # shows in the Railway logs
        result = {'error': 'The owner needs to add LCAI to the balance of the key, or raise its spending limit.' if problem.code == 402
                  else 'The AI is busy. Please try again in a minute.' if problem.code == 429
                  else 'The AI could not answer. Please try again.'}
    except Exception as problem:
        print('No answer:', repr(problem), flush=True)
        result = {'error': 'The AI could not answer. Please try again.'}
    with lock:
        jobs[number].update(result, done=True)


def start(visitor, question, items, today):
    now = time.time()
    with lock:
        for old in [n for n in jobs if now - jobs[n]['at'] > 1800]:
            del jobs[old]
        day = time.strftime('%Y-%m-%d', time.gmtime())
        if used['day'] != day:
            used.clear()
            used.update(day=day, all=0)
        if used['all'] >= DAY_LIMIT or used.get(visitor, 0) >= PEOPLE_LIMIT:
            raise Told('No more answers today. Please come back tomorrow.')
        used['all'] += 1
        used[visitor] = used.get(visitor, 0) + 1
        number = secrets.token_urlsafe(16)
        jobs[number] = {'at': now, 'done': False}
    threading.Thread(target=work, args=(number, question, items, today), daemon=True).start()
    return number


PAGE = r'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>App</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}body{margin:0;background:#14152C;color:#fff;font:18px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1100px;margin:0 auto;padding:24px 18px 40px}h1{margin:0 0 6px;font-size:clamp(28px,5vw,42px);line-height:1.15;overflow-wrap:anywhere}
h2{margin:0 0 10px;font-size:21px}p{margin:0 0 14px}.soft{color:#CCCEEF}.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:16px;align-items:start;margin-top:18px}
.card{background:#1F2145;border:1px solid #3A3D6B;border-radius:14px;padding:18px}.row{display:flex;gap:10px;flex-wrap:wrap}
label{display:block;font-weight:700;margin-bottom:6px}input,textarea{width:100%;font:inherit;color:#fff;background:#14152C;border:2px solid #5B4BFF;border-radius:10px;padding:12px}
textarea{min-height:92px;resize:vertical}button,.go{font:inherit;font-weight:700;color:#fff;background:#5B4BFF;border:0;border-radius:10px;padding:12px 18px;min-height:48px;cursor:pointer;text-decoration:none;display:inline-block}
button.quiet{background:none;border:1px solid #6d70a8;font-weight:600}button:disabled{opacity:.6;cursor:default}button:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid #fff;outline-offset:2px}
ul{list-style:none;margin:12px 0 0;padding:0}li{display:flex;gap:12px;align-items:center;justify-content:space-between;border-top:1px solid #3A3D6B;padding:10px 0;overflow-wrap:anywhere}li span{min-width:0}
#answer{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:14px}.small{font-size:15px}[hidden]{display:none!important}a{color:#CCCEEF}
</style></head><body><main>
<h1 id="name"></h1><p class="soft" id="intro"></p><p id="linkline" hidden><a class="go" id="link" target="_blank" rel="noopener"></a></p>
<div class="cols">
<section class="card" id="showncard" hidden><h2>Good to know</h2><ul id="shown" style="margin:0"></ul></section>
<section class="card" id="listcard" hidden><h2 id="listname"></h2><form id="add"><label for="entry" id="entrylabel"></label><div class="row"><input id="entry" maxlength="200" style="flex:1 1 200px" autocomplete="off"><button>Add</button></div></form>
<ul id="list"></ul><p class="soft small" style="margin:12px 0 0">Your list is kept in this browser on this device. When you ask the AI something, the list goes along with your question.</p></section>
<section class="card"><h2>Ask the AI</h2><div class="row" id="asks" style="margin-bottom:12px"></div><form id="askform"><label for="question">Your question</label><textarea id="question" maxlength="1500"></textarea><p style="margin:10px 0 0"><button id="send">Ask</button></p></form>
<div id="answer" role="status"></div><p class="soft small" id="proof" style="margin:12px 0 0"></p></section>
</div><p class="soft small" style="margin-top:22px">The answers come from AI on Lightchain, which is run by many computers. Do not type passwords or private facts. The AI can be wrong, so check what matters.</p></main>
<script>
const APP = /*APP*/;
const $ = id => document.getElementById(id), KEEP = 'my-list';
let list = [];
try { const kept = JSON.parse(localStorage.getItem(KEEP)); if (Array.isArray(kept)) list = kept.filter(x => typeof x === 'string'); } catch (e) {}
document.title = $('name').textContent = APP.name;
$('intro').textContent = APP.intro;
if (/^https:\/\//.test(APP.link)) { $('linkline').hidden = false; $('link').href = APP.link; $('link').textContent = APP.linkText || 'Open'; }
APP.shown.forEach(text => { const li = document.createElement('li'); li.textContent = text; $('shown').append(li); });
$('showncard').hidden = !APP.shown.length;
$('listcard').hidden = !APP.item;
$('listname').textContent = 'My list';
$('entrylabel').textContent = 'Add ' + APP.item;
$('entry').placeholder = APP.sample ? 'Example: ' + APP.sample : '';
function draw() {
  $('list').replaceChildren(...(list.length ? list.map((text, at) => {
    const li = document.createElement('li'), words = document.createElement('span'), out = document.createElement('button');
    words.textContent = text; out.textContent = 'Remove'; out.type = 'button'; out.className = 'quiet'; out.setAttribute('aria-label', 'Remove ' + text);
    out.onclick = () => { list.splice(at, 1); keep(); };
    li.append(words, out); return li;
  }) : [Object.assign(document.createElement('li'), {textContent: 'Nothing here yet. Add the first one above.'})]));
}
function keep() { try { localStorage.setItem(KEEP, JSON.stringify(list)); } catch (e) { $('answer').textContent = 'This browser could not save your list.'; } draw(); }
$('add').onsubmit = e => { e.preventDefault(); const text = $('entry').value.trim(); if (!text) { $('entry').focus(); return; } if (list.length >= 100) { $('answer').textContent = 'The list holds 100 lines. Remove one first.'; return; } list.push(text); $('entry').value = ''; $('entry').focus(); keep(); };
APP.asks.forEach(text => { const b = document.createElement('button'); b.type = 'button'; b.className = 'quiet'; b.textContent = text; b.onclick = () => { $('question').value = text; send(); }; $('asks').append(b); });
const wait = ms => new Promise(r => setTimeout(r, ms));
let busy = false;
async function send() {
  const question = $('question').value.trim();
  if (busy) return;
  if (!question) { $('answer').textContent = 'Type a question first.'; $('question').focus(); return; }
  busy = true; $('send').disabled = true; $('proof').textContent = '';
  const began = Date.now(), tick = setInterval(() => { $('answer').textContent = 'Lightchain is working on it. This can take a minute or two. ' + Math.round((Date.now() - began) / 1000) + ' seconds.'; }, 1000);
  let said = '';
  try {
    const today = new Date().toLocaleDateString('en-US', {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'});
    let got = await (await fetch('api/ask', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({question, items: APP.item ? list : [], today})})).json();
    let lost = 0;
    while (got.number && Date.now() - began < 600000) {
      await wait(2500);
      try { const next = await (await fetch('api/answer?number=' + encodeURIComponent(got.number))).json(); lost = 0; if (next.error || next.answer) got = next; }
      catch (e) { if (++lost > 8) throw e; }
    }
    said = got.answer || got.error || 'The AI took too long. Please try again.';
    if (got.job) $('proof').textContent = 'Answered on Lightchain' + (got.network === 'test' ? "'s test network" : '') + ' by ' + got.model + '. Job number ' + got.job + '.';
  } catch (e) { said = 'No connection. Check your internet and try again.'; }
  clearInterval(tick); $('answer').textContent = said.replace(/\*\*/g, ''); busy = false; $('send').disabled = false;
}
$('askform').onsubmit = e => { e.preventDefault(); send(); };
draw();
</script></body></html>'''


class App(BaseHTTPRequestHandler):
    timeout = 30

    def log_message(self, *words):
        pass  # nothing about visitors is written down

    def send(self, code, kind, data):
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    def tell(self, code, data):
        self.send(code, 'application/json', json.dumps(data).encode())

    def do_GET(self):
        where = urlparse(self.path)
        if where.path == '/':
            words = json.dumps({k: APP[k] for k in APP if k != 'job'}).replace('<', '\\u003c')
            return self.send(200, 'text/html; charset=utf-8', PAGE.replace('/*APP*/', words).encode())
        if where.path == '/api/answer':
            with lock:
                job = dict(jobs.get((parse_qs(where.query).get('number') or [''])[0]) or {})
            if not job:
                return self.tell(404, {'error': 'The app restarted. Please ask again.'})
            job.pop('at')
            return self.tell(200, job)
        self.tell(404, {'error': 'There is nothing here.'})

    do_HEAD = do_GET

    def do_POST(self):
        try:
            size = int(self.headers.get('Content-Length') or 0)
            data = json.loads(self.rfile.read(size)) if 0 < size <= 60000 else {}
            question = str(data['question']).strip()[:1500]
            items = [str(x)[:200] for x in list(data.get('items') or [])[:100]]
            today = str(data.get('today') or '')[:60]
        except (ValueError, KeyError, TypeError, AttributeError):
            question = ''
        if self.path != '/api/ask' or not question:
            return self.tell(400, {'error': 'Please type a question.'})
        # Railway adds the visitor's address. It is used only to count answers and is gone after a restart.
        visitor = self.headers.get('X-Real-IP') or self.client_address[0]
        try:
            self.tell(200, {'number': start(visitor, question, items, today)})
        except Told as problem:
            self.tell(429, {'error': str(problem)})


if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', int(os.environ.get('PORT', '8000'))), App).serve_forever()
