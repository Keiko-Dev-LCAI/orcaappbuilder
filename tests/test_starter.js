// The starter app: reading the AI's words, putting in the steps, and filling the file.
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');
const box = { document: { documentElement: { classList: { add() {} } }, getElementById() { return null; } }, navigator: { userAgent: 'Windows' }, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} } };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(root, 'starter.js'), 'utf8') + ';this.api={readStarter,planWithSteps,fillStarter,BUILD_STEPS};', box);
const { readStarter, planWithSteps, fillStarter, BUILD_STEPS } = box.api;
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
const none = readStarter('Only a plan.', 'a page for my choir');
ok('no block still gives an app', none.words.name && none.words.job && none.plan.includes('Only a plan.'));
ok('no room still gives steps', planWithSteps(none.plan).includes(BUILD_STEPS));
const file = fs.readFileSync(path.join(root, 'starter/main.py'), 'utf8');
const odd = { name: "O'''Neil \\ \" </script> \u2028 $& $1 \ud83d\ude00", intro: 'a\nb', item: '', sample: '', asks: ['x?'], shown: ["it's"], job: '\\n', linkText: '', link: '' };
const run = spawnSync('python3', ['-c', "import sys,json;src=sys.stdin.read();env={'__name__':'x'};exec(compile(src,'main.py','exec'),env);print(json.dumps(env['APP']))"], { input: fillStarter(file, odd), encoding: 'utf8' });
ok('odd letters come through ' + run.stderr, run.status === 0 && JSON.stringify(JSON.parse(run.stdout)) === JSON.stringify(odd));
console.log(bad ? bad + ' FAILED' : 'STARTER OK');
process.exit(bad ? 1 : 0);
