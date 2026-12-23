const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const root = path.join(__dirname, '..');
const tracked = new Set(execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean));
const dir = path.join(root, 'templates');
for (const id of fs.readdirSync(dir)) {
  const list = path.join(dir, id, 'files.json');
  if (!fs.existsSync(list)) continue;
  for (const file of JSON.parse(fs.readFileSync(list, 'utf8'))) {
    const rel = path.posix.join('templates', id, file);
    if (!fs.existsSync(path.join(root, rel))) {
      console.error('missing ' + rel);
      process.exit(1);
    }
    if (!tracked.has(rel)) {
      console.error('not tracked ' + rel);
      process.exit(1);
    }
  }
}
console.log('TEMPLATE FILES OK');
