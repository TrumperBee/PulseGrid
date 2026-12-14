const fs = require('fs');
const path = require('path');

const files = [
  'src/pages/AddMonitor.jsx',
  'src/pages/StatusPages.jsx',
  'src/pages/Settings.jsx',
  'src/pages/Monitors.jsx',
];

files.forEach((f) => {
  let content = fs.readFileSync(f, 'utf8');
  const original = content;

  // Fix pattern: 'className...${condition ? 'class1' : 'class2`}`}>content}'
  // Should be: 'className...${condition ? 'class1' : 'class2'}`}>content}'
  // The issue: backtick inside single-quoted string closes template literal early
  // Fix: move backtick outside: 'class2'}`}
  content = content.replace(
    /'([^']*?)`}`\}/g,
    "'$1'}\}"
  );

  fs.writeFileSync(f, content);
  if (content !== original) {
    console.log('Fixed:', f);
  } else {
    console.log('No changes:', f);
  }
});
