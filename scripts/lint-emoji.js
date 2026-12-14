const fs = require('fs');
const path = require('path');

const emojiRe = /[\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]|\u{2B50}|\u{FE0F}/u;

function walk(dir) {
  return fs.readdirSync(dir).flatMap(f => {
    const p = path.join(dir, f);
    return fs.statSync(p).isDirectory() ? walk(p) : p;
  });
}

const files = walk('src').concat(walk('functions/src')).filter(f => f.endsWith('.js') || f.endsWith('.jsx'));
let found = false;
files.forEach(f => {
  const c = fs.readFileSync(f, 'utf8');
  if (emojiRe.test(c)) {
    console.log(f);
    found = true;
  }
});
process.exit(found ? 1 : 0);
