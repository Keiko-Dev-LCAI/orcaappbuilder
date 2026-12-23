// The starter app: reading the AI's words, putting in the steps, and filling the file.
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');
const box = { document: { documentElement: { classList: { add() {} } }, getElementById() { return null; } }, navigator: { userAgent: 'Windows' }, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} } };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(root, 'starter.js'), 'utf8') + ';this.api={readStarter,planWithSteps,fillStarter,BUILD_STEPS,CONNECTIONS};', box);
const { readStarter, planWithSteps, fillStarter, BUILD_STEPS, CONNECTIONS } = box.api;
let bad = 0;
const ok = (what, good) => { if (!good) { bad++; console.log('FAIL ' + what); } };
const block = 'name: Pool Club\nsentence: Swim times.\npeople add: none\nsample: none\nquestions: When is it open? | Who teaches?\neveryone sees: Open at 9 | Closed on Sunday\nai job: Answer questions about the pool.';
for (const mark of ['STARTER', '**STARTER**', '## STARTER', '---\nSTARTER']) {
  const made = readStarter('A plan.\n\n[STEPS]\n\n' + mark + '\n' + block, 'a pool page');
  ok(mark + ' name', made.words.name === 'Pool Club');
  ok(mark + ' none means empty', made.words.item === '');
  ok(mark + ' lists', made.words.asks.length === 2 && made.words.shown.length === 2);
  ok(mark + ' plan is clean', !/STARTER|Swim times/.test(made.plan));
  const plan = planWithSteps(made.plan);
  ok(mark + ' steps once', plan.split(BUILD_STEPS).length === 2 && !plan.includes('[STEPS]'));
}
const live = readStarter('P\n\n[STEPS]\n\nSTARTER\nname: Sky\nquestions: What did I note?\nlive facts: Weather\nlive questions: Do I need a coat? | Will it rain?\nnext changes: Show the moon. | Save three towns.', 'weather');
ok('a ready connection is put in', live.words.live === 'weather' && live.words.liveAsks.length === 2 && live.words.next.length === 2);
ok('a ready connection needs no extra steps', !planWithSteps(live.plan, live.words).includes('Connect it to the web page'));
const paged = readStarter('P\n[STEPS]\nSTARTER\nname: Hall\nlive facts: page\nlive questions: none', 'x');
ok('a page comes after the basic app', planWithSteps(paged.plan, paged.words).indexOf('Connect it to the web page') > planWithSteps(paged.plan, paged.words).indexOf('Put your app online'));
ok('an unknown connection is none', readStarter('STARTER\nlive facts: stocks\nlive questions: a?', 'x').words.live === '');
ok('the way on is in every plan', /Keep going, one change at a time/.test(planWithSteps('p', {})));
const kinds = [...fs.readFileSync(path.join(root, 'starter/main.py'), 'utf8').matchAll(/^    '(\w+)': \(\w+, '/gm)].map(m => m[1]).join();
ok('the list and the app know the same connections', kinds === CONNECTIONS.map(c => c[0]).filter(Boolean).join());
const thought = 'THINK\nsecrets: bank account numbers\ninstead: the bank\nreaders: only her\noutside facts: none\n\n## What you are building\nA list.\n[STEPS]\nSTARTER\nname: Banks\nlive facts: rates\nlive questions: a?\nsample: One | Two';
for (const text of [thought, thought.replace('THINK', '**THINK**').replace('secrets:', '- **secrets:**'), thought.replace('\n\n## What', '\nPLAN\n## What')]) {
  const kept = readStarter(text, 'x');
  ok('thoughts stay hidden', kept.plan.startsWith('## What you are building') && !/THINK|readers/.test(kept.plan));
  ok('facts nobody asked for stay out', kept.words.live === '' && kept.words.sample === 'One');
  ok('secrets get the note', planWithSteps(kept.plan, kept.words).includes('Keep secrets out of it'));
}
const plain = readStarter('THINK\nsecrets: none\nown list: none\ntell visitors: none.\noutside facts: "weather"\n## A\n[STEPS]\nSTARTER\nname: Sky\npeople add: a note\nsample: x\nquestions: b?\neveryone sees: none\nlive facts: weather\nlive questions: d?', 'x').words;
ok('parts that are not needed stay out', plain.item === '' && !plain.shown.length && !plain.asks.length && plain.live === 'weather' && plain.liveAsks.length === 1);
ok('no secrets, no note', !planWithSteps(readStarter(thought.replace('bank account numbers', 'none'), 'x').plan, readStarter(thought.replace('bank account numbers', 'none'), 'x').words).includes('Keep secrets'));
const none = readStarter('Only a plan.', 'a page for my choir');
ok('no block still gives an app', none.words.name && none.words.job && none.plan.includes('Only a plan.'));
ok('no room still gives steps', planWithSteps(none.plan).includes(BUILD_STEPS));
const file = fs.readFileSync(path.join(root, 'starter/main.py'), 'utf8');
const odd = { name: "O'''Neil \\ \" </script> \u2028 $& $1 \ud83d\ude00", intro: 'a\nb', item: '', sample: '', asks: ['x?'], shown: ["it's"], job: '\\n', linkText: '', link: '' };
const run = spawnSync('python3', ['-c', "import sys,json;src=sys.stdin.read();env={'__name__':'x'};exec(compile(src,'main.py','exec'),env);print(json.dumps(env['APP']))"], { input: fillStarter(file, odd), encoding: 'utf8' });
ok('odd letters come through ' + run.stderr, run.status === 0 && JSON.stringify(JSON.parse(run.stdout)) === JSON.stringify(odd));
console.log(bad ? bad + ' FAILED' : 'STARTER OK');
process.exit(bad ? 1 : 0);
