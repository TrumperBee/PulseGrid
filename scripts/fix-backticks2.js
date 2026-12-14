const fs = require('fs');
const path = require('path');

const files = [
  'src/pages/Monitors.jsx',
  'src/pages/StatusPages.jsx',
  'src/pages/AddMonitor.jsx',
  'src/pages/Settings.jsx',
];

files.forEach((f) => {
  let content = fs.readFileSync(f, 'utf8');
  const original = content;

  // Fix pattern: 'some-class`}`}` where backtick is missing between } and }
  // Should be: 'some-class'}`}`
  content = content.replace(
    /'([^']*?)``\}\}/g,
    "'$1'}`}"
  );

  // Also fix: pattern where there's NO backtick at all before }}
  // Pattern: 'some-class'}}> -> 'some-class'`}`}>
  content = content.replace(
    /'([^']*?)'\}\}/g,
    "'$1'`}"
  );

  fs.writeFileSync(f, content);
  if (content !== original) {
    console.log('Fixed:', f);
  } else {
    console.log('No changes:', f);
  }
});
