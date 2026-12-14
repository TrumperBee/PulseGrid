const fs = require('fs');
const lines = fs.readFileSync('src/pages/Monitors.jsx', 'utf8').split('\n');
const line = lines[90]; // line 91 (0-indexed 90)
console.log('Length:', line.length);
for (let i = 0; i < line.length; i++) {
  const c = line.charCodeAt(i);
  if (c < 32 || c > 126) {
    console.log('Non-printable at pos ' + i + ': U+' + c.toString(16).toUpperCase() + ' context: ...' + line.substring(Math.max(0,i-5), i+5) + '...');
  }
}
console.log('First 20 chars hex:', line.substring(0, 20).split('').map(c => c.charCodeAt(0).toString(16)).join(' '));
const btIdx = line.indexOf(String.fromCharCode(96));
console.log('Backtick at:', btIdx);
console.log('Backtick char code:', btIdx >= 0 ? line.charCodeAt(btIdx) : 'not found');
console.log('Full line:', line);